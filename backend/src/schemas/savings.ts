import { z } from "zod";

// Nominal: bilangan bulat positif dalam rentang integer database.
const amountSchema = z.number().int().positive().max(2_147_483_647);

// Body buat target tabungan.
export const savingsGoalCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  targetAmount: amountSchema,
}).strict();

// Body ubah target: semua field opsional tetapi minimal satu harus diisi.
export const savingsGoalUpdateSchema = savingsGoalCreateSchema.partial().strict().refine((value) => Object.keys(value).length > 0);

// Body catat setoran: nominal, tanggal ISO, dan catatan opsional.
export const savingsContributionCreateSchema = z.object({
  amount: amountSchema,
  date: z.iso.date(),
  note: z.string().trim().max(200).nullable().optional(),
}).strict();
