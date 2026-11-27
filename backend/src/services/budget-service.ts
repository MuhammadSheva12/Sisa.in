import { prisma } from "../db/prisma.js";
import { HttpError } from "../utils/errors.js";
import { getBudgetStatus } from "../utils/budget-math.js";

// Rentang waktu satu bulan: awal bulan (termasuk) sampai awal bulan berikutnya (tidak termasuk).
function monthRange(month: string) {
  // Batas atas eksklusif (awal bulan berikutnya) memastikan setiap tanggal dalam bulan ikut terhitung.
  const start = new Date(`${month}-01T00:00:00.000Z`);
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
  return { start, end };
}

// Daftar anggaran sebulan dengan pengeluaran terpakai, sisa, persentase, dan status (SAFE/NEAR/OVER).
export async function listBudgets(userId: string, month: string) {
  const { start, end } = monthRange(month);
  // Ambil anggaran dan total pengeluaran per kategori secara paralel.
  const [budgets, expenses] = await Promise.all([
    prisma.budget.findMany({
      where: { userId, month: start },
      orderBy: { category: { name: "asc" } },
      include: { category: { select: { id: true, name: true, type: true } } },
    }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: { userId, type: "EXPENSE", date: { gte: start, lt: end } },
      _sum: { amount: true },
    }),
  ]);
  // Hanya pengeluaran pada bulan terpilih yang dihitung terhadap batas kategori.
  const spentByCategory = new Map(expenses.map((expense) => [expense.categoryId, expense._sum.amount ?? 0]));

  // Gabungkan setiap anggaran dengan pemakaiannya.
  return budgets.map((budget) => {
    const spent = spentByCategory.get(budget.categoryId) ?? 0;
    const usagePercent = Math.round((spent / budget.amount) * 100);
    return {
      id: budget.id,
      category: budget.category,
      month,
      amount: budget.amount,
      spent,
      remaining: budget.amount - spent,
      usagePercent,
      status: getBudgetStatus(usagePercent),
    };
  });
}

// Buat atau perbarui anggaran; kategori harus berjenis pengeluaran dan milik pengguna ini.
export async function upsertBudget(userId: string, input: { categoryId: string; month: string; amount: number }) {
  const category = await prisma.category.findFirst({
    where: { id: input.categoryId, userId, type: "EXPENSE" },
    select: { id: true },
  });
  if (!category) throw new HttpError(400, "INVALID_CATEGORY", "Pilih kategori pengeluaran milik akun ini.");

  // Satu anggaran per kategori per bulan (upsert memakai kunci unik userId + categoryId + month).
  const { start } = monthRange(input.month);
  return prisma.budget.upsert({
    where: { userId_categoryId_month: { userId, categoryId: input.categoryId, month: start } },
    create: { userId, categoryId: input.categoryId, month: start, amount: input.amount },
    update: { amount: input.amount },
    include: { category: { select: { id: true, name: true, type: true } } },
  });
}

// Hapus anggaran milik pengguna; 404 bila tidak ada atau milik orang lain.
export async function deleteBudget(userId: string, id: string) {
  const budget = await prisma.budget.findFirst({ where: { id, userId }, select: { id: true } });
  if (!budget) throw new HttpError(404, "BUDGET_NOT_FOUND", "Anggaran tidak ditemukan.");
  await prisma.budget.delete({ where: { id } });
}
