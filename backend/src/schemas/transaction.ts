import { z } from "zod";
import { categoryTypeSchema, uuidSchema } from "./common.js";

// Field transaksi yang dipakai bersama oleh skema buat dan ubah.
const transactionFields = {
  categoryId: uuidSchema,
  type: categoryTypeSchema,
  amount: z.number().int().positive().max(2_147_483_647),
  date: z.iso.date(),
  note: z.string().trim().max(500).nullable().optional(),
};

// Buat transaksi: semua field wajib kecuali catatan; field tak dikenal ditolak (strict).
export const transactionCreateSchema = z.object(transactionFields).strict();
export const transactionUpdateSchema = z.object(transactionFields).partial().strict().refine((value) => Object.keys(value).length > 0);

// Query daftar transaksi: filter opsional, halaman (default 1), dan batas per halaman (1-100, default 20);
// rentang tanggal terbalik ditolak.
export const transactionListQuerySchema = z.object({
  type: categoryTypeSchema.optional(),
  categoryId: uuidSchema.optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).refine((value) => !value.from || !value.to || value.from <= value.to, {
  message: "Tanggal mulai harus sebelum atau sama dengan tanggal akhir.",
  path: ["from"],
});
