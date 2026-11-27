import { PrismaClient } from "@prisma/client";

// Satu instance Prisma Client dipakai bersama agar koneksi database tidak berlipat.
export const prisma = new PrismaClient();
