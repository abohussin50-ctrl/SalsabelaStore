import { Router } from "express";
import { db } from "@workspace/db";
import { reviewsTable, booksTable } from "@workspace/db";
import { eq, avg, sql } from "drizzle-orm";
import { CreateReviewBody, ListReviewsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const parsed = ListReviewsQueryParams.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "bookId required" });
  const { bookId } = parsed.data;

  const reviews = await db.select().from(reviewsTable).where(eq(reviewsTable.bookId, Number(bookId)));
  res.json(reviews.map(r => ({
    id: r.id,
    bookId: r.bookId,
    reviewerName: r.reviewerName,
    rating: r.rating,
    comment: r.comment ?? null,
    createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
  })));
});

router.post("/", async (req, res) => {
  const body = CreateReviewBody.parse(req.body);
  const [review] = await db.insert(reviewsTable).values(body).returning();

  const [stats] = await db.select({
    avg: avg(reviewsTable.rating),
    count: sql<number>`count(*)`,
  }).from(reviewsTable).where(eq(reviewsTable.bookId, body.bookId));

  await db.update(booksTable).set({
    rating: stats.avg ?? "0",
    reviewCount: Number(stats.count),
  }).where(eq(booksTable.id, body.bookId));

  res.status(201).json({
    id: review.id,
    bookId: review.bookId,
    reviewerName: review.reviewerName,
    rating: review.rating,
    comment: review.comment ?? null,
    createdAt: review.createdAt instanceof Date ? review.createdAt.toISOString() : review.createdAt,
  });
});

export default router;
