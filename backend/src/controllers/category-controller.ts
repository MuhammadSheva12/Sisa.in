import type { RequestHandler } from "express";
import { categoryCreateSchema, categoryUpdateSchema } from "../schemas/category.js";
import { uuidSchema } from "../schemas/common.js";
import { createCategory, deleteCategory, listCategories, updateCategory } from "../services/category-service.js";
import { HttpError } from "../utils/errors.js";

// Ambil id pengguna dari request; 401 bila tidak ada.
function userId(request: Parameters<RequestHandler>[0]) {
  if (!request.userId) throw new HttpError(401, "UNAUTHORIZED", "Silakan masuk untuk melanjutkan.");
  return request.userId;
}

// Validasi parameter :id sebagai UUID.
function categoryId(request: Parameters<RequestHandler>[0]) {
  return uuidSchema.parse(request.params.id);
}

// GET /categories: daftar kategori milik pengguna.
export const getCategories: RequestHandler = async (request, response) => {
  response.json({ data: await listCategories(userId(request)) });
};

// POST /categories: tambah kategori baru.
export const postCategory: RequestHandler = async (request, response) => {
  const input = categoryCreateSchema.parse(request.body);
  response.status(201).json({ data: await createCategory(userId(request), input) });
};

// PATCH /categories/:id: ubah kategori.
export const patchCategory: RequestHandler = async (request, response) => {
  const input = categoryUpdateSchema.parse(request.body);
  response.json({ data: await updateCategory(userId(request), categoryId(request), input) });
};

// DELETE /categories/:id: hapus kategori (kategori bawaan atau yang masih dipakai ditolak oleh service).
export const removeCategory: RequestHandler = async (request, response) => {
  await deleteCategory(userId(request), categoryId(request));
  response.status(204).end();
};

