import { Router } from "express";
import { db } from "@workspace/db";
import { wishlistTable, booksTable, categoriesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { AddToWishlistBody, GetWishlistQueryParams } from "@workspace/api-zod";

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
  const parsed = GetWishlistQueryParams.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "sessionId required" });
  const { sessionId } = parsed.data;

  const items = await db.select().from(wishlistTable).where(eq(wishlistTable.sessionId, sessionId));
  const books = await db.select().from(booksTable);
  const categories = await db.select().from(categoriesTable);
  const bookMap = Object.fromEntries(books.map(b => [b.id, b]));
  const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));

  res.json(items.map(item => {
    const book = bookMap[item.bookId];
    return {
      id: item.id,
      sessionId: item.sessionId,
      bookId: item.bookId,
      book: book ? formatBook(book, catMap[book.categoryId]) : null,
      addedAt: item.addedAt instanceof Date ? item.addedAt.toISOString() : item.addedAt,
    };
  }).filter(i => i.book !== null));
});

router.post("/", async (req, res) => {
  const body = AddToWishlistBody.parse(req.body);
  const existing = await db.select().from(wishlistTable)
    .where(and(eq(wishlistTable.sessionId, body.sessionId), eq(wishlistTable.bookId, body.bookId)))
    .limit(1);

  if (existing.length > 0) {
    const [book] = await db.select().from(booksTable).where(eq(booksTable.id, body.bookId));
    const [cat] = book ? await db.select().from(categoriesTable).where(eq(categoriesTable.id, book.categoryId)) : [undefined];
    return res.status(201).json({
      id: existing[0].id,
      sessionId: existing[0].sessionId,
      bookId: existing[0].bookId,
      book: book ? formatBook(book, cat?.name) : null,
      addedAt: existing[0].addedAt instanceof Date ? existing[0].addedAt.toISOString() : existing[0].addedAt,
    });
  }

  const [item] = await db.insert(wishlistTable).values(body).returning();
  const [book] = await db.select().from(booksTable).where(eq(booksTable.id, item.bookId));
  const [cat] = book ? await db.select().from(categoriesTable).where(eq(categoriesTable.id, book.categoryId)) : [undefined];

  res.status(201).json({
    id: item.id,
    sessionId: item.sessionId,
    bookId: item.bookId,
    book: book ? formatBook(book, cat?.name) : null,
    addedAt: item.addedAt instanceof Date ? item.addedAt.toISOString() : item.addedAt,
  });
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(wishlistTable).where(eq(wishlistTable.id, id));
  res.status(204).send();
});

export default router;
