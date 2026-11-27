import "dotenv/config";
import { z } from "zod";

// Aturan validasi variabel lingkungan; aplikasi gagal start bila ada yang salah atau kurang.
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.url().default("http://localhost:3000"),
  DATABASE_URL: z.url(),
  // Kunci penanda token login: minimal 32 karakter.
  JWT_SECRET: z.string().min(32),
});

// Objek env yang sudah tervalidasi dan dipakai seluruh backend.
export const env = envSchema.parse(process.env);
