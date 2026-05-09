import { Router } from "express";
import { db } from "@workspace/db";
import {
  booksTable,
  categoriesTable,
  cartItemsTable,
  orderItemsTable,
  reviewsTable,
  wishlistTable,
} from "@workspace/db";
import { eq, like, gte, lte, desc, asc, and, sql, or } from "drizzle-orm";
import {
  CreateBookBody,
  ListBooksQueryParams,
} from "@workspace/api-zod";
import { requireAdmin } from "../lib/admin-auth";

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
    hasDownloadFile: !!book.fileUrl,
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
  const parsed = ListBooksQueryParams.safeParse(req.query);
  const params = parsed.success ? parsed.data : {};
  const page = params.page ?? 1;
  const limit = params.limit ?? 12;
  const offset = (page - 1) * limit;

  const conditions: any[] = [];
  if (params.category) {
    const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.slug, params.category));
    if (cat) conditions.push(eq(booksTable.categoryId, cat.id));
    else return res.json({ books: [], total: 0, page, totalPages: 0 });
  }
  if (params.search) {
    const term = `%${params.search}%`;
    conditions.push(or(like(booksTable.title, term), like(booksTable.author, term)));
  }
  if (params.minPrice != null) conditions.push(gte(booksTable.price, String(params.minPrice)));
  if (params.maxPrice != null) conditions.push(lte(booksTable.price, String(params.maxPrice)));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  let orderBy;
  switch (params.sort) {
    case "price_asc": orderBy = asc(booksTable.price); break;
    case "price_desc": orderBy = desc(booksTable.price); break;
    case "rating": orderBy = desc(booksTable.rating); break;
    case "bestseller": orderBy = desc(booksTable.isBestseller); break;
    default: orderBy = desc(booksTable.createdAt);
  }

  const [books, [{ count }]] = await Promise.all([
    db.select().from(booksTable).where(whereClause).orderBy(orderBy).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(booksTable).where(whereClause),
  ]);

  const categories = await db.select().from(categoriesTable);
  const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));

  res.json({
    books: books.map(b => formatBook(b, catMap[b.categoryId])),
    total: count,
    page,
    totalPages: Math.ceil(count / limit),
  });
});

router.post("/", requireAdmin, async (req, res) => {
  try {
    const body = CreateBookBody.parse(req.body);
    const [book] = await db.insert(booksTable).values({
      ...body,
      price: String(body.price),
      originalPrice: body.originalPrice != null ? String(body.originalPrice) : null,
    }).returning();
    res.status(201).json(formatBook(book));
  } catch (err: any) {
    if (err?.name === "ZodError" || Array.isArray(err?.issues)) {
      const firstMsg = err.issues?.[0]?.message ?? "Invalid request data";
      return res.status(400).json({ error: "Validation failed", message: firstMsg });
    }
    throw err;
  }
});

router.get("/featured", async (req, res) => {
  const books = await db.select().from(booksTable).where(eq(booksTable.isFeatured, true)).limit(8);
  const categories = await db.select().from(categoriesTable);
  const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));
  res.json(books.map(b => formatBook(b, catMap[b.categoryId])));
});

router.get("/bestsellers", async (req, res) => {
  const books = await db.select().from(booksTable).where(eq(booksTable.isBestseller, true)).orderBy(desc(booksTable.rating)).limit(8);
  const categories = await db.select().from(categoriesTable);
  const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));
  res.json(books.map(b => formatBook(b, catMap[b.categoryId])));
});

router.get("/new-arrivals", async (req, res) => {
  const books = await db.select().from(booksTable).where(eq(booksTable.isNewArrival, true)).orderBy(desc(booksTable.createdAt)).limit(8);
  const categories = await db.select().from(categoriesTable);
  const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));
  res.json(books.map(b => formatBook(b, catMap[b.categoryId])));
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [book] = await db.select().from(booksTable).where(eq(booksTable.id, id));
  if (!book) return res.status(404).json({ error: "Not found" });
  const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, book.categoryId));
  res.json(formatBook(book, cat?.name));
});

router.put("/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const body = CreateBookBody.parse(req.body);
    const [book] = await db.update(booksTable).set({
      ...body,
      price: String(body.price),
      originalPrice: body.originalPrice != null ? String(body.originalPrice) : null,
    }).where(eq(booksTable.id, id)).returning();
    if (!book) return res.status(404).json({ error: "Not found" });
    res.json(formatBook(book));
  } catch (err: any) {
    if (err?.name === "ZodError" || Array.isArray(err?.issues)) {
      const firstMsg = err.issues?.[0]?.message ?? "Invalid request data";
      return res.status(400).json({ error: "Validation failed", message: firstMsg });
    }
    throw err;
  }
});

router.delete("/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  if (!id || isNaN(id)) return res.status(400).json({ error: "Invalid book id" });

  // Cascade-delete all related records first to avoid FK constraint violations
  await Promise.all([
    db.delete(cartItemsTable).where(eq(cartItemsTable.bookId, id)),
    db.delete(wishlistTable).where(eq(wishlistTable.bookId, id)),
    db.delete(reviewsTable).where(eq(reviewsTable.bookId, id)),
    db.delete(orderItemsTable).where(eq(orderItemsTable.bookId, id)),
  ]);

  await db.delete(booksTable).where(eq(booksTable.id, id));
  res.status(204).send();
});

router.get("/:id/related", async (req, res) => {
  const id = parseInt(req.params.id);
  const [book] = await db.select().from(booksTable).where(eq(booksTable.id, id));
  if (!book) return res.status(404).json({ error: "Not found" });
  const related = await db.select().from(booksTable)
    .where(and(eq(booksTable.categoryId, book.categoryId), sql`${booksTable.id} != ${id}`))
    .limit(4);
  const categories = await db.select().from(categoriesTable);
  const catMap = Object.fromEntries(categories.map(c => [c.id, c.name]));
  res.json(related.map(b => formatBook(b, catMap[b.categoryId])));
});

export default router;
