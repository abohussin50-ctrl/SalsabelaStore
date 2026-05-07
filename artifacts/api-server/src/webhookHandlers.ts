import Stripe from "stripe";
import {
  getStripeSync,
  getStripeCredentials,
} from "./lib/stripeClient";
import { db } from "@workspace/db";
import {
  cartItemsTable,
  booksTable,
  ordersTable,
  orderItemsTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./lib/logger";

export class WebhookHandlers {
  static async processWebhook(
    payload: Buffer,
    signature: string,
  ): Promise<void> {
    if (!Buffer.isBuffer(payload)) {
      throw new Error(
        "STRIPE WEBHOOK ERROR: Payload must be a Buffer. " +
          "This usually means express.json() parsed the body before reaching this handler. " +
          "FIX: Ensure webhook route is registered BEFORE app.use(express.json()).",
      );
    }

    const sync = await getStripeSync();
    await sync.processWebhook(payload, signature);

    try {
      const { secretKey, webhookSecret } = await getStripeCredentials();
      const stripe = new Stripe(secretKey);
      const event = stripe.webhooks.constructEvent(
        payload,
        signature,
        webhookSecret ?? "",
      );

      if (event.type === "checkout.session.completed") {
        await WebhookHandlers.handleCheckoutComplete(
          event.data.object as Stripe.Checkout.Session,
        );
      }
    } catch (err: any) {
      logger.warn({ err: err.message }, "Custom webhook event handling skipped");
    }
  }

  static async handleCheckoutComplete(
    session: Stripe.Checkout.Session,
  ): Promise<void> {
    const { sessionId, customerName, customerEmail, customerPhone } =
      session.metadata ?? {};

    if (!sessionId || !customerName || !customerEmail) {
      logger.warn({ sessionId: session.id }, "Webhook: missing metadata, skipping order creation");
      return;
    }

    const [existing] = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.stripeSessionId, session.id));
    if (existing) return;

    const cartItems = await db
      .select()
      .from(cartItemsTable)
      .where(eq(cartItemsTable.sessionId, sessionId));

    if (cartItems.length === 0) {
      logger.warn({ sessionId }, "Webhook: cart already cleared or empty");
      return;
    }

    const books = await db.select().from(booksTable);
    const bookMap = Object.fromEntries(books.map((b) => [b.id, b]));

    let totalAmount = 0;
    for (const item of cartItems) {
      const book = bookMap[item.bookId];
      if (book) totalAmount += Number(book.price) * item.quantity;
    }

    await db.transaction(async (tx) => {
      const [order] = await tx
        .insert(ordersTable)
        .values({
          sessionId,
          stripeSessionId: session.id,
          customerName,
          customerEmail,
          customerPhone: customerPhone || null,
          shippingAddress: "Digital Delivery",
          city: "N/A",
          country: "N/A",
          status: "paid",
          totalAmount: String(totalAmount.toFixed(2)),
        })
        .returning();

      for (const item of cartItems) {
        const book = bookMap[item.bookId];
        if (!book) continue;
        await tx.insert(orderItemsTable).values({
          orderId: order.id,
          bookId: item.bookId,
          bookTitle: book.title,
          bookAuthor: book.author,
          quantity: item.quantity,
          price: book.price,
        });
      }

      await tx
        .delete(cartItemsTable)
        .where(eq(cartItemsTable.sessionId, sessionId));

      logger.info({ orderId: order.id, stripeSessionId: session.id }, "Order created from Stripe payment");
    });
  }
}
