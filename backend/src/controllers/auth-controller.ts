import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../db/prisma.js";
import { loginSchema, registerSchema } from "../schemas/auth.js";
import { authenticateUser, registerUser } from "../services/auth-service.js";
import { HttpError } from "../utils/errors.js";

// Opsi cookie sesi: httpOnly (tidak terbaca JavaScript), secure dan SameSite=None di produksi, berlaku 7 hari.
const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: env.NODE_ENV === "production" ? "none" as const : "lax" as const,
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

// Buat token login (JWT) berlaku 7 hari berisi id pengguna, lalu simpan sebagai cookie.
function setSessionCookie(response: Parameters<RequestHandler>[1], userId: string) {
  const token = jwt.sign({}, env.JWT_SECRET, { subject: userId, expiresIn: "7d" });
  response.cookie("sisa_token", token, cookieOptions);
}

// POST /auth/register: validasi input, buat akun beserta kategori bawaan, lalu langsung masuk.
export const register: RequestHandler = async (request, response) => {
  const input = registerSchema.parse(request.body);
  const user = await registerUser(input);
  setSessionCookie(response, user.id);
  response.status(201).json({ data: { user } });
};

// POST /auth/login: validasi input, cek email dan kata sandi, lalu pasang cookie sesi.
export const login: RequestHandler = async (request, response) => {
  const input = loginSchema.parse(request.body);
  const user = await authenticateUser(input.email, input.password);
  setSessionCookie(response, user.id);
  response.json({ data: { user } });
};

// POST /auth/logout: hapus cookie sesi.
export const logout: RequestHandler = (_request, response) => {
  response.clearCookie("sisa_token", { ...cookieOptions, maxAge: undefined });
  response.json({ data: { message: "Kamu berhasil keluar." } });
};

// GET /auth/me: data pengguna yang sedang masuk; dipakai frontend untuk memeriksa sesi.
export const currentUser: RequestHandler = async (request, response) => {
  if (!request.userId) throw new HttpError(401, "UNAUTHORIZED", "Silakan masuk untuk melanjutkan.");
  const user = await prisma.user.findUnique({
    where: { id: request.userId },
    select: { id: true, name: true, email: true, createdAt: true },
  });
  if (!user) throw new HttpError(401, "UNAUTHORIZED", "Akun tidak ditemukan.");
  response.json({ data: { user } });
};
