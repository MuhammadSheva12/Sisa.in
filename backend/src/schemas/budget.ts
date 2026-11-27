import { z } from "zod";
import { uuidSchema } from "./common.js";

// Format bulan YYYY-MM.
const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

// Body PUT /budgets: kategori, bulan, dan batas (bilangan bulat positif dalam rentang integer database).
export const budgetUpsertSchema = z.object({
  categoryId: uuidSchema,
  month: monthSchema,
  amount: z.number().int().positive().max(2_147_483_647),
}).strict();

// Query GET /budgets: bulan bersifat opsional.
export const budgetListQuerySchema = z.object({ month: monthSchema.optional() });
