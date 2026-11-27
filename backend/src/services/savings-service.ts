import { prisma } from "../db/prisma.js";
import { HttpError } from "../utils/errors.js";

// Sertakan riwayat setoran (terbaru dulu) setiap kali target dibaca.
const goalInclude = {
  contributions: { orderBy: [{ date: "desc" as const }, { createdAt: "desc" as const }] },
};

// Tambahkan angka turunan (terkumpul, sisa, progres, status tercapai) ke data target.
function summarizeGoal(goal: NonNullable<Awaited<ReturnType<typeof findGoal>>>) {
  // Setoran dipisah dari transaksi arus kas sehingga menabung tidak dihitung sebagai pengeluaran.
  const savedAmount = goal.contributions.reduce((sum, contribution) => sum + contribution.amount, 0);
  // Buang field internal (userId, goalId) agar tidak ikut terkirim ke klien.
  const { userId, ...publicGoal } = goal;
  void userId;
  return {
    ...publicGoal,
    contributions: goal.contributions.map(({ goalId, ...contribution }) => {
      void goalId;
      return contribution;
    }),
    // Angka turunan: terkumpul, sisa (tidak pernah negatif), progres (maksimal 100%), dan status tercapai.
    savedAmount,
    remainingAmount: Math.max(0, goal.targetAmount - savedAmount),
    progressPercent: Math.min(100, Math.round((savedAmount / goal.targetAmount) * 100)),
    isComplete: savedAmount >= goal.targetAmount,
  };
}

// Cari target milik pengguna (null bila tidak ada).
async function findGoal(userId: string, id: string) {
  return prisma.savingsGoal.findFirst({ where: { id, userId }, include: goalInclude });
}

// Sama seperti findGoal, tetapi melempar 404 bila target tidak ditemukan.
async function requireGoal(userId: string, id: string) {
  const goal = await findGoal(userId, id);
  if (!goal) throw new HttpError(404, "SAVINGS_GOAL_NOT_FOUND", "Target tabungan tidak ditemukan.");
  return goal;
}

// Semua target pengguna, yang terbaru di atas.
export async function listSavingsGoals(userId: string) {
  const goals = await prisma.savingsGoal.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, include: goalInclude });
  return goals.map((goal) => summarizeGoal(goal));
}

// Buat target baru lalu kembalikan dengan angka turunannya.
export async function createSavingsGoal(userId: string, input: { name: string; targetAmount: number }) {
  const goal = await prisma.savingsGoal.create({ data: { ...input, userId }, select: { id: true } });
  return summarizeGoal(await requireGoal(userId, goal.id));
}

// Ubah nama atau jumlah target.
export async function updateSavingsGoal(userId: string, id: string, input: { name?: string; targetAmount?: number }) {
  await requireGoal(userId, id);
  await prisma.savingsGoal.update({ where: { id }, data: input });
  return summarizeGoal(await requireGoal(userId, id));
}

// Hapus target; setorannya ikut terhapus (cascade).
export async function deleteSavingsGoal(userId: string, id: string) {
  await requireGoal(userId, id);
  await prisma.savingsGoal.delete({ where: { id } });
}

// Catat setoran ke target milik pengguna lalu kembalikan target yang sudah diperbarui.
export async function addSavingsContribution(userId: string, goalId: string, input: { amount: number; date: string; note?: string | null }) {
  await requireGoal(userId, goalId);
  await prisma.savingsContribution.create({
    data: { goalId, amount: input.amount, date: new Date(`${input.date}T00:00:00.000Z`), note: input.note },
  });
  return summarizeGoal(await requireGoal(userId, goalId));
}

// Hapus satu setoran; dipastikan setoran itu milik target milik pengguna ini.
export async function deleteSavingsContribution(userId: string, goalId: string, contributionId: string) {
  const goal = await prisma.savingsGoal.findFirst({
    where: { id: goalId, userId, contributions: { some: { id: contributionId } } },
    select: { id: true },
  });
  if (!goal) throw new HttpError(404, "SAVINGS_CONTRIBUTION_NOT_FOUND", "Setoran tabungan tidak ditemukan.");
  await prisma.savingsContribution.delete({ where: { id: contributionId } });
  return summarizeGoal(await requireGoal(userId, goalId));
}
