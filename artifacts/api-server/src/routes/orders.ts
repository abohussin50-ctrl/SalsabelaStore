import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable, orderItemsTable, cartItemsTable, booksTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateOrderBody, UpdateOrderStatusBody } from "@workspace/api-zod";

const router = Router();

async function getOrderWithItems(id: number) {
  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
  if (!order) return null;
  const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, id));
  return {
    id: order.id,
    sessionId: order.sessionId,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone ?? null,
    shippingAddress: order.shippingAddress,
    city: order.city,
    country: order.country,
    status: order.status,
    totalAmount: Number(order.totalAmount),
    items: items.map(i => ({
      id: i.id,
      orderId: i.orderId,
      bookId: i.bookId,
      bookTitle: i.bookTitle,
      bookAuthor: i.bookAuthor,
      quantity: i.quantity,
      price: Number(i.price),
    })),
    createdAt: order.createdAt instanceof Date ? order.createdAt.toISOString() : order.createdAt,
  };
}

router.get("/", async (req, res) => {
  const orders = await db.select().from(ordersTable);
  const result = await Promise.all(orders.map(o => getOrderWithItems(o.id)));
  res.json(result.filter(Boolean));
});

router.post("/", async (req, res) => {
  const body = CreateOrderBody.parse(req.body);

  const cartItems = await db.select().from(cartItemsTable).where(eq(cartItemsTable.sessionId, body.sessionId));
  if (cartItems.length === 0) {
    return res.status(400).json({ error: "Cart is empty" });
  }

  const bookIds = cartItems.map(i => i.bookId);
  const books = await db.select().from(booksTable);
  const bookMap = Object.fromEntries(books.map(b => [b.id, b]));

  let totalAmount = 0;
  for (const item of cartItems) {
    const book = bookMap[item.bookId];
    if (book) totalAmount += Number(book.price) * item.quantity;
  }

  const [order] = await db.insert(ordersTable).values({
    ...body,
    totalAmount: String(totalAmount),
    status: "pending",
  }).returning();

  for (const item of cartItems) {
    const book = bookMap[item.bookId];
    if (book) {
      await db.insert(orderItemsTable).values({
        orderId: order.id,
        bookId: item.bookId,
        bookTitle: book.title,
        bookAuthor: book.author,
        quantity: item.quantity,
        price: book.price,
      });
    }
  }

  await db.delete(cartItemsTable).where(eq(cartItemsTable.sessionId, body.sessionId));

  const result = await getOrderWithItems(order.id);
  res.status(201).json(result);
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const order = await getOrderWithItems(id);
  if (!order) return res.status(404).json({ error: "Not found" });
  res.json(order);
});

router.put("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const body = UpdateOrderStatusBody.parse(req.body);
  const [order] = await db.update(ordersTable).set({ status: body.status }).where(eq(ordersTable.id, id)).returning();
  if (!order) return res.status(404).json({ error: "Not found" });
  const result = await getOrderWithItems(id);
  res.json(result);
});

export default router;
