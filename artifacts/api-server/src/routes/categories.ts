import { Router } from "express";
import { db } from "@workspace/db";
import { categoriesTable, booksTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { CreateCategoryBody } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const categories = await db.select().from(categoriesTable);
  const counts = await db.select({
    categoryId: booksTable.categoryId,
    count: sql<number>`count(*)`,
  }).from(booksTable).groupBy(booksTable.categoryId);

  const countMap = Object.fromEntries(counts.map(c => [c.categoryId, Number(c.count)]));

  res.json(categories.map(c => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description ?? null,
    icon: c.icon ?? null,
    bookCount: countMap[c.id] ?? 0,
  })));
});

router.post("/", async (req, res) => {
  const body = CreateCategoryBody.parse(req.body);
  const [cat] = await db.insert(categoriesTable).values(body).returning();
  res.status(201).json({ ...cat, bookCount: 0 });
});

export default router;
