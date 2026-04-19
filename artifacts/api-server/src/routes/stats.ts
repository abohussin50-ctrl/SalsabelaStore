import { Router } from "express";
import { db } from "@workspace/db";
import { booksTable, categoriesTable, ordersTable, reviewsTable } from "@workspace/db";
import { eq, avg, sql } from "drizzle-orm";

const router = Router();

router.get("/store", async (req, res) => {
  const [totalBooks] = await db.select({ count: sql<number>`count(*)` }).from(booksTable);
  const [totalCategories] = await db.select({ count: sql<number>`count(*)` }).from(categoriesTable);
  const [totalOrders] = await db.select({ count: sql<number>`count(*)` }).from(ordersTable);
  const [totalReviews] = await db.select({ count: sql<number>`count(*)` }).from(reviewsTable);
  const [avgRating] = await db.select({ avg: avg(reviewsTable.rating) }).from(reviewsTable);
  const [featuredCount] = await db.select({ count: sql<number>`count(*)` }).from(booksTable).where(eq(booksTable.isFeatured, true));
  const [bestsellersCount] = await db.select({ count: sql<number>`count(*)` }).from(booksTable).where(eq(booksTable.isBestseller, true));

  res.json({
    totalBooks: Number(totalBooks.count),
    totalCategories: Number(totalCategories.count),
    totalOrders: Number(totalOrders.count),
    totalReviews: Number(totalReviews.count),
    averageRating: Number(avgRating.avg ?? 0),
    featuredCount: Number(featuredCount.count),
    bestsellersCount: Number(bestsellersCount.count),
  });
});

export default router;
