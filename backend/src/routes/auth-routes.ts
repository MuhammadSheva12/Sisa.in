import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { currentUser, login, logout, register } from "../controllers/auth-controller.js";
import { authRequired } from "../middleware/auth.js";

// Route autentikasi: /register, /login, /logout, dan /me.
export const authRoutes = Router();
// Batasi lonjakan daftar dan masuk per IP klien (20 kali per 15 menit); pakai store bersama bila API berjalan di banyak instance.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false });

// Daftar dan masuk memakai pembatas; keluar tidak perlu, dan /me wajib login.
authRoutes.post("/register", authLimiter, register);
authRoutes.post("/login", authLimiter, login);
authRoutes.post("/logout", logout);
authRoutes.get("/me", authRequired, currentUser);
