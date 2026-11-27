import type { RequestHandler } from "express";
import { budgetListQuerySchema, budgetUpsertSchema } from "../schemas/budget.js";
import { uuidSchema } from "../schemas/common.js";
import { deleteBudget, listBudgets, upsertBudget } from "../services/budget-service.js";
import { HttpError } from "../utils/errors.js";

// Ambil id pengguna dari request; 401 bila tidak ada.
function userId(request: Parameters<RequestHandler>[0]) {
  if (!request.userId) throw new HttpError(401, "UNAUTHORIZED", "Silakan masuk untuk melanjutkan.");
  return request.userId;
}

// GET /budgets?month=YYYY-MM: anggaran sebulan (default bulan berjalan) beserta pemakaiannya.
export const getBudgets: RequestHandler = async (request, response) => {
  const { month = new Date().toISOString().slice(0, 7) } = budgetListQuerySchema.parse(request.query);
  response.json({ data: await listBudgets(userId(request), month) });
};

// PUT /budgets: buat atau perbarui anggaran satu kategori pada satu bulan.
export const putBudget: RequestHandler = async (request, response) => {
  const input = budgetUpsertSchema.parse(request.body);
  response.json({ data: await upsertBudget(userId(request), input) });
};

// DELETE /budgets/:id: hapus anggaran; id divalidasi sebagai UUID.
export const removeBudget: RequestHandler = async (request, response) => {
  await deleteBudget(userId(request), uuidSchema.parse(request.params.id));
  response.status(204).end();
};
