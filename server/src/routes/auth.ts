import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma";
import { logEvent } from "../lib/audit";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();
const SECRET = process.env.JWT_SECRET || "dev_secret";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post("/register", async (req, res: Response) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!name || !email || !password)
    return res.status(400).json({ error: "Name, email and password are required" });
  if (!EMAIL_RE.test(email))
    return res.status(400).json({ error: "Invalid email format" });
  if (password.length < 8)
    return res.status(400).json({ error: "Password must be at least 8 characters" });

  try {
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return res.status(409).json({ error: "Email already registered" });

    const password_hash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password_hash },
    });

    await logEvent(user.user_id, "REGISTER", null, req.ip);
    return res.status(201).json({
      message: "Account created",
      user: { id: user.user_id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err: any) {
    if (err?.code === "P2002") {
      return res.status(409).json({ error: "Email already registered" });
    }
    console.error("Register error:", err);
    return res.status(500).json({ error: "Registration failed. Please try again." });
  }
});

router.post("/login", async (req, res: Response) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!email || !password)
    return res.status(400).json({ error: "Email and password are required" });

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });

    const token = jwt.sign(
      { userId: user.user_id, email: user.email, role: user.role },
      SECRET,
      { expiresIn: "7d" }
    );

    await logEvent(user.user_id, "LOGIN", null, req.ip);
    return res.json({
      token,
      user: { id: user.user_id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Login failed. Please try again." });
  }
});

router.get("/me", requireAuth, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({ where: { user_id: req.user!.userId } });
  if (!user) return res.status(404).json({ error: "User not found" });
  return res.json({
    id: user.user_id,
    name: user.name,
    email: user.email,
    role: user.role,
  });
});

router.post("/logout", requireAuth, async (req: AuthRequest, res: Response) => {
  await logEvent(req.user!.userId, "LOGOUT", null, req.ip);
  return res.json({ message: "Logged out" });
});

export default router;
