import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

// Seed data demo untuk lingkungan lokal; aman dijalankan berulang kali (memakai upsert dan pengecekan data yang ada).
const prisma = new PrismaClient();
// Akun demo; hanya untuk lingkungan lokal, jangan dipakai di lingkungan publik.
const DEMO_EMAIL = "demo@sisa.in";
const DEMO_PASSWORD = "SisaInDemo2026!";

// Siapkan akun demo, kategori bawaan, target tabungan, anggaran, dan beberapa transaksi contoh.
async function main() {
  // Buat atau perbarui akun demo dengan kata sandi ter-hash.
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: { passwordHash },
    create: { name: "Pengguna Demo", email: DEMO_EMAIL, passwordHash },
  });
  // Kategori bawaan yang sama dengan yang dibuat saat pendaftaran.
  const defaults = [
    ["Gaji", "INCOME"], ["Usaha / freelance", "INCOME"], ["Pemasukan lain", "INCOME"],
    ["Makan", "EXPENSE"], ["Transport", "EXPENSE"], ["Kebutuhan", "EXPENSE"], ["Hiburan", "EXPENSE"], ["Tagihan", "EXPENSE"], ["Kesehatan", "EXPENSE"], ["Lainnya", "EXPENSE"],
  ] as const;
  for (const [name, type] of defaults) {
    await prisma.category.upsert({ where: { userId_name_type: { userId: user.id, name, type } }, update: {}, create: { userId: user.id, name, type, isDefault: true } });
  }
  // Peta nama kategori ke datanya untuk dipakai saat membuat anggaran dan transaksi.
  const category = await prisma.category.findMany({ where: { userId: user.id } });
  const byName = new Map(category.map((item) => [item.name, item]));
  // Tanggal acuan (UTC): awal bulan ini, hari ini, dan seminggu lalu.
  const now = new Date();
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const savingsToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const savingsEarlier = new Date(savingsToday.getTime() - 7 * 24 * 60 * 60 * 1000);
  // Buat target tabungan "Dana darurat" beserta dua setoran contoh bila belum ada.
  const savingsGoal = await prisma.savingsGoal.findFirst({ where: { userId: user.id, name: "Dana darurat" } });
  if (!savingsGoal) {
    await prisma.savingsGoal.create({
      data: {
        userId: user.id,
        name: "Dana darurat",
        targetAmount: 5_000_000,
        contributions: { create: [
          { amount: 500_000, date: savingsEarlier, note: "Setoran awal" },
          { amount: 250_000, date: savingsToday, note: "Setoran bulanan" },
        ] },
      },
    });
  }
  // Anggaran contoh bulan ini untuk Makan dan Transport.
  await prisma.budget.upsert({ where: { userId_categoryId_month: { userId: user.id, categoryId: byName.get("Makan")!.id, month } }, update: { amount: 2_000_000 }, create: { userId: user.id, categoryId: byName.get("Makan")!.id, month, amount: 2_000_000 } });
  await prisma.budget.upsert({ where: { userId_categoryId_month: { userId: user.id, categoryId: byName.get("Transport")!.id, month } }, update: { amount: 800_000 }, create: { userId: user.id, categoryId: byName.get("Transport")!.id, month, amount: 800_000 } });
  // Tambahkan transaksi contoh hanya bila akun demo belum punya transaksi.
  const count = await prisma.transaction.count({ where: { userId: user.id } });
  if (!count) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    await prisma.transaction.createMany({ data: [
      { userId: user.id, categoryId: byName.get("Gaji")!.id, type: "INCOME", amount: 8_500_000, date, note: "Gaji bulanan" },
      { userId: user.id, categoryId: byName.get("Makan")!.id, type: "EXPENSE", amount: 85_000, date, note: "Makan siang" },
      { userId: user.id, categoryId: byName.get("Transport")!.id, type: "EXPENSE", amount: 32_000, date, note: "Transportasi" },
    ] });
  }
  // Beri tahu bahwa akun demo sudah siap dipakai.
  console.info(`Akun demo siap: ${DEMO_EMAIL}`);
}

// Jalankan seed: tandai gagal bila ada error, dan selalu putuskan koneksi database di akhir.
main().catch((error: unknown) => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
