import { CategoryType } from "@prisma/client";
import { prisma } from "../db/prisma.js";
import { HttpError } from "../utils/errors.js";

// Kolom yang boleh dikirim ke klien (tanpa userId).
const transactionSelect = {
  id: true,
  type: true,
  amount: true,
  date: true,
  note: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true, type: true } },
} as const;

// Pastikan kategori milik pengguna dan jenisnya cocok dengan jenis transaksi.
async function assertOwnedCategory(userId: string, categoryId: string, type: CategoryType) {
  const category = await prisma.category.findFirst({ where: { id: categoryId, userId } });
  if (!category) throw new HttpError(400, "INVALID_CATEGORY", "Kategori tidak ditemukan untuk akun ini.");
  if (category.type !== type) throw new HttpError(400, "CATEGORY_TYPE_MISMATCH", "Jenis transaksi harus sesuai dengan jenis kategori.");
}

// Daftar transaksi: terapkan kepemilikan, filter, urutan, dan paginasi dalam satu lingkup query.
export async function listTransactions(userId: string, query: {
  type?: CategoryType; categoryId?: string; from?: string; to?: string; page: number; limit: number;
}) {
  // Filter: selalu per pengguna, lalu jenis, kategori, dan rentang tanggal bila diisi.
  const where = {
    userId,
    ...(query.type ? { type: query.type } : {}),
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.from || query.to ? { date: {
      ...(query.from ? { gte: new Date(`${query.from}T00:00:00.000Z`) } : {}),
      ...(query.to ? { lte: new Date(`${query.to}T00:00:00.000Z`) } : {}),
    } } : {}),
  };
  // Ambil satu halaman data dan jumlah total dalam satu transaksi database; terbaru di atas.
  const [data, total] = await prisma.$transaction([
    prisma.transaction.findMany({ where, select: transactionSelect, orderBy: [{ date: "desc" }, { createdAt: "desc" }], skip: (query.page - 1) * query.limit, take: query.limit }),
    prisma.transaction.count({ where }),
  ]);
  return { data, meta: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}

// Ambil satu transaksi milik pengguna; 404 bila tidak ada.
export async function getTransaction(userId: string, id: string) {
  const transaction = await prisma.transaction.findFirst({ where: { id, userId }, select: transactionSelect });
  if (!transaction) throw new HttpError(404, "TRANSACTION_NOT_FOUND", "Transaksi tidak ditemukan.");
  return transaction;
}

// Catat transaksi baru setelah kategori divalidasi.
export async function createTransaction(userId: string, input: {
  categoryId: string; type: CategoryType; amount: number; date: string; note?: string | null;
}) {
  await assertOwnedCategory(userId, input.categoryId, input.type);
  return prisma.transaction.create({
    data: { ...input, userId, date: new Date(`${input.date}T00:00:00.000Z`) },
    select: transactionSelect,
  });
}

// Ubah sebagian field transaksi milik pengguna.
export async function updateTransaction(userId: string, id: string, input: {
  categoryId?: string; type?: CategoryType; amount?: number; date?: string; note?: string | null;
}) {
  const existing = await prisma.transaction.findFirst({ where: { id, userId } });
  if (!existing) throw new HttpError(404, "TRANSACTION_NOT_FOUND", "Transaksi tidak ditemukan.");
  // Validasi ulang kategori memakai nilai baru, atau nilai lama bila tidak diubah.
  const categoryId = input.categoryId ?? existing.categoryId;
  const type = input.type ?? existing.type;
  await assertOwnedCategory(userId, categoryId, type);
  return prisma.transaction.update({
    where: { id },
    data: { ...input, ...(input.date ? { date: new Date(`${input.date}T00:00:00.000Z`) } : {}) },
    select: transactionSelect,
  });
}

// Hapus transaksi milik pengguna; 404 bila tidak ada.
export async function deleteTransaction(userId: string, id: string) {
  const existing = await prisma.transaction.findFirst({ where: { id, userId }, select: { id: true } });
  if (!existing) throw new HttpError(404, "TRANSACTION_NOT_FOUND", "Transaksi tidak ditemukan.");
  await prisma.transaction.delete({ where: { id } });
}
