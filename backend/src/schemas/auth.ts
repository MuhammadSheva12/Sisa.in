import { z } from "zod";

// Validasi pendaftaran: nama 2-100 karakter, email dinormalkan ke huruf kecil, kata sandi 8-72 byte (batas bcrypt).
export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().trim().transform((email) => email.toLowerCase()),
  password: z.string().min(8).max(72).refine((password) => Buffer.byteLength(password, "utf8") <= 72, "Kata sandi terlalu panjang."),
}).strict();

// Validasi masuk: email dinormalkan; kata sandi tidak boleh kosong dan maksimal 72 byte.
export const loginSchema = z.object({
  email: z.email().trim().transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(72).refine((password) => Buffer.byteLength(password, "utf8") <= 72, "Kata sandi terlalu panjang."),
}).strict();
