import { z } from "zod";
import { categoryTypeSchema } from "./common.js";

// Body kategori: nama, jenis, serta warna (hex) dan ikon opsional.
export const categoryCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  type: categoryTypeSchema,
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  icon: z.string().max(40).optional(),
}).strict();

// Body ubah kategori: semua field opsional tetapi minimal satu harus diisi.
export const categoryUpdateSchema = categoryCreateSchema.partial().refine((value) => Object.keys(value).length > 0);
