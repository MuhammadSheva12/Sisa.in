import { prisma } from "../db/prisma.js";

// Hitung ringkasan dasbor: total bulan ini, tren 6 bulan terakhir, dan pengeluaran per kategori.
export async function getDashboardSummary(userId: string, month: string) {
  // Rentang waktu: awal bulan terpilih, awal bulan berikutnya, dan awal enam bulan ke belakang.
  const firstDay = new Date(`${month}-01T00:00:00.000Z`);
  const nextMonth = new Date(Date.UTC(firstDay.getUTCFullYear(), firstDay.getUTCMonth() + 1, 1));
  const sixMonthsAgo = new Date(Date.UTC(firstDay.getUTCFullYear(), firstDay.getUTCMonth() - 5, 1));
  // Agregasi yang saling lepas dijalankan paralel; semua query dibatasi pada transaksi milik pengguna ini.
  const [income, expense, groupedTransactions, categorySpending, expenseCategories] = await Promise.all([
    prisma.transaction.aggregate({ where: { userId, type: "INCOME", date: { gte: firstDay, lt: nextMonth } }, _sum: { amount: true } }),
    prisma.transaction.aggregate({ where: { userId, type: "EXPENSE", date: { gte: firstDay, lt: nextMonth } }, _sum: { amount: true } }),
    prisma.transaction.groupBy({
      by: ["type", "date"],
      where: { userId, date: { gte: sixMonthsAgo, lt: nextMonth } },
      _sum: { amount: true },
    }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: { userId, type: "EXPENSE", date: { gte: firstDay, lt: nextMonth } },
      _sum: { amount: true },
    }),
    prisma.category.findMany({ where: { userId, type: "EXPENSE" }, select: { id: true, name: true } }),
  ]);

  // Mulai dari enam bulan kosong agar sumbu grafik tetap stabil walau tidak ada transaksi.
  const trend = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(firstDay.getUTCFullYear(), firstDay.getUTCMonth() - 5 + index, 1));
    const key = date.toISOString().slice(0, 7);
    return { month: key, income: 0, expense: 0 };
  });
  // Isi total tiap bulan dari transaksi yang sudah dikelompokkan per tanggal.
  const trendByMonth = new Map(trend.map((item) => [item.month, item]));
  for (const item of groupedTransactions) {
    const key = item.date.toISOString().slice(0, 7);
    const target = trendByMonth.get(key);
    if (target) target[item.type === "INCOME" ? "income" : "expense"] += item._sum.amount ?? 0;
  }

  // Susun hasil akhir; kategori diurutkan dari pengeluaran terbesar.
  return {
    month,
    income: income._sum.amount ?? 0,
    expense: expense._sum.amount ?? 0,
    balance: (income._sum.amount ?? 0) - (expense._sum.amount ?? 0),
    trend,
    categorySpending: categorySpending
      .map((item) => ({
        categoryId: item.categoryId,
        name: expenseCategories.find((category) => category.id === item.categoryId)?.name ?? "Kategori",
        amount: item._sum.amount ?? 0,
      }))
      .sort((a, b) => b.amount - a.amount),
  };
}
