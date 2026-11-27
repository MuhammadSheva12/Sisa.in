import type { RequestHandler } from "express";
import { savingsContributionCreateSchema, savingsGoalCreateSchema, savingsGoalUpdateSchema } from "../schemas/savings.js";
import { uuidSchema } from "../schemas/common.js";
import { addSavingsContribution, createSavingsGoal, deleteSavingsContribution, deleteSavingsGoal, listSavingsGoals, updateSavingsGoal } from "../services/savings-service.js";
import { HttpError } from "../utils/errors.js";

// Ambil id pengguna dari request; 401 bila tidak ada.
function userId(request: Parameters<RequestHandler>[0]) {
  if (!request.userId) throw new HttpError(401, "UNAUTHORIZED", "Silakan masuk untuk melanjutkan.");
  return request.userId;
}

// Validasi parameter :goalId sebagai UUID.
function goalId(request: Parameters<RequestHandler>[0]) {
  return uuidSchema.parse(request.params.goalId);
}

// GET /savings-goals: semua target tabungan beserta progresnya.
export const getSavingsGoals: RequestHandler = async (request, response) => {
  response.json({ data: await listSavingsGoals(userId(request)) });
};

// POST /savings-goals: buat target baru.
export const postSavingsGoal: RequestHandler = async (request, response) => {
  const input = savingsGoalCreateSchema.parse(request.body);
  response.status(201).json({ data: await createSavingsGoal(userId(request), input) });
};

// PATCH /savings-goals/:goalId: ubah nama atau jumlah target.
export const patchSavingsGoal: RequestHandler = async (request, response) => {
  const input = savingsGoalUpdateSchema.parse(request.body);
  response.json({ data: await updateSavingsGoal(userId(request), goalId(request), input) });
};

// DELETE /savings-goals/:goalId: hapus target beserta setorannya.
export const removeSavingsGoal: RequestHandler = async (request, response) => {
  await deleteSavingsGoal(userId(request), goalId(request));
  response.status(204).end();
};

// POST /savings-goals/:goalId/contributions: catat setoran.
export const postSavingsContribution: RequestHandler = async (request, response) => {
  const input = savingsContributionCreateSchema.parse(request.body);
  response.status(201).json({ data: await addSavingsContribution(userId(request), goalId(request), input) });
};

// DELETE /savings-goals/:goalId/contributions/:contributionId: hapus satu setoran.
export const removeSavingsContribution: RequestHandler = async (request, response) => {
  const contributionId = uuidSchema.parse(request.params.contributionId);
  response.json({ data: await deleteSavingsContribution(userId(request), goalId(request), contributionId) });
};
