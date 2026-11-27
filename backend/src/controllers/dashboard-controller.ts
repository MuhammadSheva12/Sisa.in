import type { RequestHandler } from "express";
import { z } from "zod";
import { getDashboardSummary } from "../services/dashboard-service.js";
import { HttpError } from "../utils/errors.js";

// Query opsional ?month=YYYY-MM.
const querySchema = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional() });

// GET /dashboard/summary: ringkasan bulan terpilih (default bulan berjalan).
export const getSummary: RequestHandler = async (request, response) => {
  if (!request.userId) throw new HttpError(401, "UNAUTHORIZED", "Silakan masuk untuk melanjutkan.");
  const { month = new Date().toISOString().slice(0, 7) } = querySchema.parse(request.query);
  response.json({ data: await getDashboardSummary(request.userId, month) });
};
