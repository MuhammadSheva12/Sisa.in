import type { RequestHandler } from "express";
import { transactionCreateSchema, transactionListQuerySchema, transactionUpdateSchema } from "../schemas/transaction.js";
import { uuidSchema } from "../schemas/common.js";
import { createTransaction, deleteTransaction, getTransaction, listTransactions, updateTransaction } from "../services/transaction-service.js";
import { HttpError } from "../utils/errors.js";

// Ambil id pengguna dari request; 401 bila tidak ada.
function userId(request: Parameters<RequestHandler>[0]) {
  if (!request.userId) throw new HttpError(401, "UNAUTHORIZED", "Silakan masuk untuk melanjutkan.");
  return request.userId;
}

// Validasi parameter :id sebagai UUID.
function transactionId(request: Parameters<RequestHandler>[0]) {
  return uuidSchema.parse(request.params.id);
}

// GET /transactions: daftar transaksi dengan filter dan paginasi dari query string.
export const getTransactions: RequestHandler = async (request, response) => {
  response.json(await listTransactions(userId(request), transactionListQuerySchema.parse(request.query)));
};

// GET /transactions/:id: satu transaksi.
export const getTransactionById: RequestHandler = async (request, response) => {
  response.json({ data: await getTransaction(userId(request), transactionId(request)) });
};

// POST /transactions: catat transaksi baru.
export const postTransaction: RequestHandler = async (request, response) => {
  const input = transactionCreateSchema.parse(request.body);
  response.status(201).json({ data: await createTransaction(userId(request), input) });
};

// PATCH /transactions/:id: ubah sebagian field transaksi.
export const patchTransaction: RequestHandler = async (request, response) => {
  const input = transactionUpdateSchema.parse(request.body);
  response.json({ data: await updateTransaction(userId(request), transactionId(request), input) });
};

// DELETE /transactions/:id: hapus transaksi.
export const removeTransaction: RequestHandler = async (request, response) => {
  await deleteTransaction(userId(request), transactionId(request));
  response.status(204).end();
};

