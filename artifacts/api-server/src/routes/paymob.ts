import { Router } from "express";
import { createHmac } from "crypto";
import { db } from "@workspace/db";
import {
  cartItemsTable,
  booksTable,
  ordersTable,
  orderItemsTable,
} from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();
const PAYMOB_BASE = "https://accept.paymob.com/api";

async function getAuthToken(): Promise<string> {
  const apiKey = process.env.PAYMOB_API_KEY;
  if (!apiKey) throw new Error("PAYMOB_API_KEY is not configured");
  const res = await fetch(`${PAYMOB_BASE}/auth/tokens`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ api_key: apiKey }),
  });
  if (!res.ok) throw new Error(`Paymob auth failed: ${res.status}`);
  const data = (await res.json()) as { token: string };
  return data.token;
}

async function createPaymobOrder(
  authToken: string,
  amountCents: number,
  items: Array<{ name: string; amount_cents: number; description: string; quantity: number }>,
  merchantOrderId: string,
): Promise<number> {
  const res = await fetch(`${PAYMOB_BASE}/ecommerce/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      auth_token: authToken,
      delivery_needed: false,
      amount_cents: amountCents,
      currency: "EGP",
      merchant_order_id: merchantOrderId,
      items,
    }),
  });
  if (!res.ok) throw new Error(`Paymob order creation failed: ${res.status}`);
  const data = (await res.json()) as { id: number };
  return data.id;
}

async function getPaymentKey(
  authToken: string,
  amountCents: number,
  paymobOrderId: number,
  billingData: Record<string, string>,
): Promise<string> {
  const integrationId = process.env.PAYMOB_INTEGRATION_ID;
  if (!integrationId) throw new Error("PAYMOB_INTEGRATION_ID is not configured");
  const res = await fetch(`${PAYMOB_BASE}/acceptance/payment_keys`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      auth_token: authToken,
      amount_cents: amountCents,
      expiration: 3600,
      order_id: paymobOrderId,
      billing_data: billingData,
      currency: "EGP",
      integration_id: parseInt(integrationId),
    }),
  });
  if (!res.ok) throw new Error(`Paymob payment key failed: ${res.status}`);
  const data = (await res.json()) as { token: string };
  return data.token;
}

// POST /api/paymob/checkout
router.post("/paymob/checkout", async (req, res) => {
  const { sessionId, customerName, customerEmail, customerPhone, shippingAddress, city, country } = req.body;

  if (!sessionId || !customerName || !customerEmail) {
    return res.status(400).json({ error: "sessionId, customerName, and customerEmail are required" });
  }

  const iframeId = process.env.PAYMOB_IFRAME_ID;
  if (!process.env.PAYMOB_API_KEY || !process.env.PAYMOB_INTEGRATION_ID || !iframeId) {
    return res.status(503).json({ error: "Paymob is not configured. Please set PAYMOB_API_KEY, PAYMOB_INTEGRATION_ID, and PAYMOB_IFRAME_ID." });
  }

  const cartItems = await db.select().from(cartItemsTable).where(eq(cartItemsTable.sessionId, sessionId));
  if (cartItems.length === 0) return res.status(400).json({ error: "Cart is empty" });

  const bookIds = cartItems.map((item) => item.bookId);
  const books = await db.select().from(booksTable).where(inArray(booksTable.id, bookIds));
  const bookMap = Object.fromEntries(books.map((b) => [b.id, b]));

  const totalCents = cartItems.reduce((sum, item) => {
    return sum + Math.round(Number(bookMap[item.bookId]?.price ?? 0) * 100) * item.quantity;
  }, 0);

  const nameParts = customerName.trim().split(" ");
  const firstName = nameParts[0] || customerName;
  const lastName = nameParts.slice(1).join(" ") || "N/A";

  try {
    // Create local order first to get an ID as merchant_order_id
    const [order] = await db.insert(ordersTable).values({
      sessionId,
      customerName,
      customerEmail,
      customerPhone: customerPhone || null,
      shippingAddress: shippingAddress || "N/A",
      city: city || "N/A",
      country: country || "N/A",
      status: "pending",
      totalAmount: String(totalCents / 100),
    }).returning();

    await db.insert(orderItemsTable).values(
      cartItems.map((item) => {
        const book = bookMap[item.bookId]!;
        return {
          orderId: order.id,
          bookId: item.bookId,
          bookTitle: book.title,
          bookAuthor: book.author,
          quantity: item.quantity,
          price: String(book.price),
        };
      }),
    );

    // Paymob 3-step flow
    const authToken = await getAuthToken();

    const paymobItems = cartItems.map((item) => {
      const book = bookMap[item.bookId]!;
      return {
        name: book.title,
        amount_cents: Math.round(Number(book.price) * 100),
        description: book.author,
        quantity: item.quantity,
      };
    });

    const paymobOrderId = await createPaymobOrder(authToken, totalCents, paymobItems, String(order.id));

    await db.update(ordersTable)
      .set({ paymobOrderId: String(paymobOrderId) })
      .where(eq(ordersTable.id, order.id));

    const paymentToken = await getPaymentKey(authToken, totalCents, paymobOrderId, {
      first_name: firstName,
      last_name: lastName,
      email: customerEmail,
      phone_number: customerPhone || "N/A",
      apartment: "N/A",
      floor: "N/A",
      street: shippingAddress || "N/A",
      building: "N/A",
      shipping_method: "PKG",
      postal_code: "N/A",
      city: city || "N/A",
      country: country || "EG",
      state: city || "N/A",
    });

    // Clear cart
    await db.delete(cartItemsTable).where(eq(cartItemsTable.sessionId, sessionId));

    const url = `https://accept.paymob.com/api/acceptance/iframes/${iframeId}?payment_token=${paymentToken}`;
    res.json({ url, orderId: order.id });
  } catch (err: any) {
    logger.error({ err: err.message }, "Paymob checkout error");
    res.status(502).json({ error: err.message || "Payment gateway error" });
  }
});

// POST /api/paymob/callback — Paymob HMAC webhook
router.post("/paymob/callback", async (req, res) => {
  const hmacSecret = process.env.PAYMOB_HMAC_SECRET;
  const receivedHmac = req.query.hmac as string | undefined;

  if (hmacSecret && receivedHmac) {
    const obj = req.body?.obj ?? {};
    const concatStr = [
      obj.amount_cents, obj.created_at, obj.currency,
      obj.error_occured, obj.has_parent_transaction,
      obj.id, obj.integration_id, obj.is_3d_secure,
      obj.is_auth, obj.is_capture, obj.is_refunded,
      obj.is_standalone_payment, obj.is_voided,
      obj.order?.id, obj.owner, obj.pending,
      obj.source_data?.pan, obj.source_data?.sub_type, obj.source_data?.type,
      obj.success,
    ].join("");

    const computed = createHmac("sha512", hmacSecret).update(concatStr).digest("hex");
    if (computed !== receivedHmac) {
      logger.warn("Paymob webhook HMAC mismatch");
      return res.status(401).end();
    }
  }

  try {
    const obj = req.body?.obj ?? {};
    if (obj.success === true) {
      const merchantOrderId = obj.order?.merchant_order_id;
      if (merchantOrderId) {
        await db.update(ordersTable)
          .set({ status: "paid" })
          .where(eq(ordersTable.id, parseInt(String(merchantOrderId))));
      }
    }
  } catch (err: any) {
    logger.error({ err: err.message }, "Paymob callback error");
  }

  res.status(200).json({ received: true });
});

// GET /api/paymob/order/:orderId
router.get("/paymob/order/:orderId", async (req, res) => {
  const orderId = parseInt(req.params.orderId);
  if (!orderId || isNaN(orderId)) return res.status(400).json({ error: "Invalid orderId" });
  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, orderId));
  if (!order) return res.status(404).json({ error: "Order not found" });
  res.json({ orderId: order.id, status: order.status });
});

export default router;
