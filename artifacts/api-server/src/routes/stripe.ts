import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  cartItemsTable,
  booksTable,
  ordersTable,
} from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import { getUncachableStripeClient } from "../lib/stripeClient";

const router: IRouter = Router();

router.post("/stripe/checkout-session", async (req, res) => {
  const { sessionId, customerName, customerEmail, customerPhone } = req.body;

  if (!sessionId || !customerName || !customerEmail) {
    return res
      .status(400)
      .json({ error: "sessionId, customerName, and customerEmail are required" });
  }

  const cartItems = await db
    .select()
    .from(cartItemsTable)
    .where(eq(cartItemsTable.sessionId, sessionId));

  if (cartItems.length === 0) {
    return res.status(400).json({ error: "Cart is empty" });
  }

  const bookIds = cartItems.map((item) => item.bookId);
  const books = await db
    .select()
    .from(booksTable)
    .where(inArray(booksTable.id, bookIds));
  const bookMap = Object.fromEntries(books.map((b) => [b.id, b]));

  const stripe = await getUncachableStripeClient();
  const domain =
    process.env.REPLIT_DOMAINS?.split(",")[0] || "localhost";
  const origin = domain.startsWith("localhost")
    ? `http://${domain}`
    : `https://${domain}`;

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    mode: "payment",
    customer_email: customerEmail,
    metadata: {
      sessionId,
      customerName,
      customerEmail,
      customerPhone: customerPhone || "",
    },
    line_items: cartItems.map((item) => {
      const book = bookMap[item.bookId]!;
      const images = book.coverImage?.startsWith("http")
        ? [book.coverImage]
        : [];
      return {
        price_data: {
          currency: "usd",
          unit_amount: Math.round(Number(book.price) * 100),
          product_data: {
            name: book.title,
            description: book.author,
            images,
          },
        },
        quantity: item.quantity,
      };
    }),
    success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/checkout`,
  });

  res.json({ url: session.url });
});

router.get("/stripe/order-by-session/:stripeSessionId", async (req, res) => {
  const { stripeSessionId } = req.params;
  const [order] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.stripeSessionId, stripeSessionId));

  if (!order) {
    return res.status(404).json({ error: "Order not found yet" });
  }

  res.json({ orderId: order.id, status: order.status });
});

export default router;
