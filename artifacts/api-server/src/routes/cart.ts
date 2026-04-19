import { Router } from "express";
import { db } from "@workspace/db";
import { cartItemsTable, booksTable, categoriesTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { AddToCartBody, UpdateCartItemBody, GetCartQueryParams } from "@workspace/api-zod";

const router = Router();

function formatBook(book: any, categoryName?: string | null) {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    description: book.description,
    price: Number(book.price),
    originalPrice: book.originalPrice ? Number(book.originalPrice) : null,
    coverImage: book.coverImage,
    categoryId: book.categoryId,
    categoryName: categoryName ?? null,
    isbn: book.isbn ?? null,
    publisher: book.publisher ?? null,
    publishedYear: book.publishedYear ?? null,
    pages: book.pages ?? null,
    language: book.language ?? null,
    stock: book.stock,
    rating: Number(book.rating),
    reviewCount: book.reviewCount,
    isFeatured: book.isFeatured,
    isBestseller: book.isBestseller,
    isNewArrival: book.isNewArrival,
    createdAt: book.createdAt instanceof Date ? book.createdAt.toISOString() : book.createdAt,
  };
}

router.get("/", async (req, res) => {
  const parsed = GetCartQueryParams.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "sessionId required" });
  const { sessionId } = parsed.data;

  const items = await db.select().from(cartItemsTable)
    .where(eq(cartItemsTable.sessionId, sessionId));

  if (items.length === 0) {
    return res.json({ items: [], subtotal: 0, itemCount: 0 });
  }

  const books = await db.select().from(booksTable);
  const categories = await db.select().from(categoriesTable);
  const bookMap = Object.fromEntries(books.map(b => [b.id, b]));
  const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));

  const cartItems = items.map(item => {
    const book = bookMap[item.bookId];
    return {
      id: item.id,
      sessionId: item.sessionId,
      bookId: item.bookId,
      quantity: item.quantity,
      book: book ? formatBook(book, catMap[book.categoryId]) : null,
    };
  }).filter(i => i.book !== null);

  const subtotal = cartItems.reduce((sum, i) => sum + (i.book!.price * i.quantity), 0);
  const itemCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  res.json({ items: cartItems, subtotal, itemCount });
});

router.post("/", async (req, res) => {
  const body = AddToCartBody.parse(req.body);
  const existing = await db.select().from(cartItemsTable)
    .where(and(eq(cartItemsTable.sessionId, body.sessionId), eq(cartItemsTable.bookId, body.bookId)))
    .limit(1);

  let item;
  if (existing.length > 0) {
    [item] = await db.update(cartItemsTable)
      .set({ quantity: existing[0].quantity + body.quantity })
      .where(eq(cartItemsTable.id, existing[0].id))
      .returning();
  } else {
    [item] = await db.insert(cartItemsTable).values(body).returning();
  }

  const [book] = await db.select().from(booksTable).where(eq(booksTable.id, item.bookId));
  const [cat] = book ? await db.select().from(categoriesTable).where(eq(categoriesTable.id, book.categoryId)) : [undefined];

  res.status(201).json({
    id: item.id,
    sessionId: item.sessionId,
    bookId: item.bookId,
    quantity: item.quantity,
    book: book ? formatBook(book, cat?.name) : null,
  });
});

router.put("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const body = UpdateCartItemBody.parse(req.body);
  const [item] = await db.update(cartItemsTable).set({ quantity: body.quantity }).where(eq(cartItemsTable.id, id)).returning();
  if (!item) return res.status(404).json({ error: "Not found" });
  const [book] = await db.select().from(booksTable).where(eq(booksTable.id, item.bookId));
  const [cat] = book ? await db.select().from(categoriesTable).where(eq(categoriesTable.id, book.categoryId)) : [undefined];
  res.json({
    id: item.id,
    sessionId: item.sessionId,
    bookId: item.bookId,
    quantity: item.quantity,
    book: book ? formatBook(book, cat?.name) : null,
  });
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(cartItemsTable).where(eq(cartItemsTable.id, id));
  res.status(204).send();
});

export default router;
