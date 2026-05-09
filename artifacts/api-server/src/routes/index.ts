import { Router, type IRouter } from "express";
import healthRouter from "./health";
import booksRouter from "./books";
import categoriesRouter from "./categories";
import cartRouter from "./cart";
import ordersRouter from "./orders";
import reviewsRouter from "./reviews";
import wishlistRouter from "./wishlist";
import statsRouter from "./stats";
import adminRouter from "./admin";
import storageRouter from "./storage";
import paymobRouter from "./paymob";
import downloadsRouter from "./downloads";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/books", booksRouter);
router.use("/categories", categoriesRouter);
router.use("/cart", cartRouter);
router.use("/orders", ordersRouter);
router.use("/reviews", reviewsRouter);
router.use("/wishlist", wishlistRouter);
router.use("/stats", statsRouter);
router.use("/admin", adminRouter);
router.use(storageRouter);
router.use(paymobRouter);
router.use(downloadsRouter);

export default router;
