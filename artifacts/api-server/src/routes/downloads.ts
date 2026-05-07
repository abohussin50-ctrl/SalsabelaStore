import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  booksTable,
  ordersTable,
  orderItemsTable,
} from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  ObjectStorageService,
  ObjectNotFoundError,
} from "../lib/objectStorage";

const router: IRouter = Router();
const storageService = new ObjectStorageService();

const ALLOWED_STATUSES = new Set(["paid", "confirmed", "shipped", "delivered"]);

router.get("/downloads/:bookId", async (req, res) => {
  const bookId = parseInt(req.params.bookId, 10);
  const orderId = parseInt(String(req.query.orderId ?? ""), 10);

  if (isNaN(bookId) || isNaN(orderId)) {
    return res.status(400).json({ error: "Invalid bookId or orderId" });
  }

  const [order] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.id, orderId));

  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }

  if (!ALLOWED_STATUSES.has(order.status)) {
    return res
      .status(403)
      .json({ error: "Payment required to download this book" });
  }

  const [item] = await db
    .select()
    .from(orderItemsTable)
    .where(
      and(
        eq(orderItemsTable.orderId, orderId),
        eq(orderItemsTable.bookId, bookId),
      ),
    );

  if (!item) {
    return res
      .status(403)
      .json({ error: "This book is not part of the specified order" });
  }

  const [book] = await db
    .select()
    .from(booksTable)
    .where(eq(booksTable.id, bookId));

  if (!book?.fileUrl) {
    return res
      .status(404)
      .json({ error: "No download file is available for this book" });
  }

  const fileUrl = book.fileUrl;

  if (fileUrl.startsWith("/objects/")) {
    try {
      const objectFile = await storageService.getObjectEntityFile(fileUrl);
      const response = await storageService.downloadObject(objectFile, 3600);
      const contentType =
        response.headers.get("Content-Type") || "application/octet-stream";
      const safeTitle = book.title.replace(/[^\w\s-]/g, "").trim();
      res.setHeader("Content-Type", contentType);
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${safeTitle}.pdf"`,
      );
      const arrayBuffer = await response.arrayBuffer();
      res.send(Buffer.from(arrayBuffer));
    } catch (err: any) {
      if (err instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "Download file not found" });
      }
      req.log.error({ err }, "Failed to stream download");
      return res.status(500).json({ error: "Download failed" });
    }
  } else {
    res.redirect(fileUrl);
  }
});

export default router;
