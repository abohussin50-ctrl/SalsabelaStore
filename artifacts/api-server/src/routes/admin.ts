import { Router } from "express";

const router = Router();

router.post("/login", (req, res) => {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    return res.status(500).json({ error: "Admin password not configured on server" });
  }
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!password || password !== expected) {
    return res.status(401).json({ error: "Invalid password" });
  }
  res.json({ token: expected, ok: true });
});

router.get("/verify", (req, res) => {
  const expected = process.env.ADMIN_PASSWORD;
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!expected || !token || token !== expected) {
    return res.status(401).json({ ok: false });
  }
  res.json({ ok: true });
});

export default router;
