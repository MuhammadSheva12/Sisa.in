import { Prisma } from "@prisma/client";
import { prisma } from "../db/prisma.js";
import { HttpError } from "../utils/errors.js";

// Ubah error database menjadi pesan API yang konsisten.
function rethrowDatabaseError(error: unknown): never {
  // P2002 = nama duplikat, P2003 = masih dipakai data lain (foreign key).
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    throw new HttpError(409, "CATEGORY_EXISTS", "Kategori dengan nama dan jenis ini sudah ada.");
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
    throw new HttpError(409, "CATEGORY_IN_USE", "Kategori masih dipakai transaksi dan tidak dapat dihapus.");
  }
  throw error;
}

// Daftar kategori pengguna, diurutkan berdasarkan jenis lalu nama.
export function listCategories(userId: string) {
  return prisma.category.findMany({
    where: { userId },
    orderBy: [{ type: "asc" }, { name: "asc" }],
    select: { id: true, name: true, type: true, color: true, icon: true, isDefault: true, createdAt: true, updatedAt: true },
  });
}

// Tambah kategori; nama duplikat pada jenis yang sama ditolak.
export async function createCategory(userId: string, input: { name: string; type: "INCOME" | "EXPENSE"; color?: string; icon?: string }) {
  try {
    return await prisma.category.create({ data: { ...input, userId }, select: { id: true, name: true, type: true, color: true, icon: true, isDefault: true, createdAt: true, updatedAt: true } });
  } catch (error) {
    rethrowDatabaseError(error);
  }
}

// Ubah kategori milik pengguna.
export async function updateCategory(userId: string, id: string, input: { name?: string; type?: "INCOME" | "EXPENSE"; color?: string; icon?: string }) {
  const existing = await prisma.category.findFirst({ where: { id, userId } });
  if (!existing) throw new HttpError(404, "CATEGORY_NOT_FOUND", "Kategori tidak ditemukan.");
  // Jenis kategori tidak boleh diubah bila sudah dipakai transaksi agar data lama tetap konsisten.
  if (input.type && input.type !== existing.type) {
    const usedByTransactions = await prisma.transaction.count({ where: { categoryId: id } });
    if (usedByTransactions > 0) throw new HttpError(409, "CATEGORY_IN_USE", "Jenis kategori tidak dapat diubah karena sudah dipakai transaksi.");
  }
  try {
    return await prisma.category.update({ where: { id }, data: input, select: { id: true, name: true, type: true, color: true, icon: true, isDefault: true, createdAt: true, updatedAt: true } });
  } catch (error) {
    rethrowDatabaseError(error);
  }
}

// Hapus kategori; kategori bawaan tidak boleh dihapus, dan yang masih dipakai ditolak database.
export async function deleteCategory(userId: string, id: string) {
  const existing = await prisma.category.findFirst({ where: { id, userId } });
  if (!existing) throw new HttpError(404, "CATEGORY_NOT_FOUND", "Kategori tidak ditemukan.");
  if (existing.isDefault) throw new HttpError(409, "DEFAULT_CATEGORY", "Kategori bawaan tidak dapat dihapus.");
  try {
    await prisma.category.delete({ where: { id } });
  } catch (error) {
    rethrowDatabaseError(error);
  }
}
