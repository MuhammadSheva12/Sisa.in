import { z } from "zod";

// Jenis kategori/transaksi dan validasi UUID yang dipakai bersama.
export const categoryTypeSchema = z.enum(["INCOME", "EXPENSE"]);
export const uuidSchema = z.uuid();

// Validasi nilai dengan skema; melempar ZodError bila tidak valid.
export function parseOrThrow<T>(schema: z.ZodType<T>, value: unknown) {
  return schema.parse(value);
}
