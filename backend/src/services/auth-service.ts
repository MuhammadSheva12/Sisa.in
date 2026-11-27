import bcrypt from "bcrypt";
import { prisma } from "../db/prisma.js";
import { HttpError } from "../utils/errors.js";

// Kategori bawaan yang otomatis dibuat untuk setiap akun baru.
const defaultCategories = [
  { name: "Gaji", type: "INCOME" as const },
  { name: "Usaha / freelance", type: "INCOME" as const },
  { name: "Pemasukan lain", type: "INCOME" as const },
  { name: "Makan", type: "EXPENSE" as const },
  { name: "Transport", type: "EXPENSE" as const },
  { name: "Kebutuhan", type: "EXPENSE" as const },
  { name: "Hiburan", type: "EXPENSE" as const },
  { name: "Tagihan", type: "EXPENSE" as const },
  { name: "Kesehatan", type: "EXPENSE" as const },
  { name: "Lainnya", type: "EXPENSE" as const },
];

// Buat akun beserta kategori bawaannya dalam satu operasi database.
export async function registerUser(input: { name: string; email: string; password: string }) {
  // Tolak email yang sudah terdaftar.
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new HttpError(409, "EMAIL_IN_USE", "Email tersebut sudah terdaftar.");

  // Simpan hash bcrypt (cost 12), bukan kata sandi asli.
  const passwordHash = await bcrypt.hash(input.password, 12);
  return prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      categories: { create: defaultCategories.map((category) => ({ ...category, isDefault: true })) },
    },
    select: { id: true, name: true, email: true, createdAt: true },
  });
}

// Cek kredensial: pesan error sama untuk email tidak dikenal maupun kata sandi salah, agar email tidak bisa ditebak.
export async function authenticateUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, "INVALID_CREDENTIALS", "Email atau kata sandi tidak sesuai.");
  }
  return { id: user.id, name: user.name, email: user.email };
}
