// Status pemakaian anggaran.
export type BudgetStatus = "SAFE" | "NEAR" | "OVER";

// Batas 80% dan 100% sudah termasuk (>=) agar sesuai dengan teks peringatan di dasbor.
export function getBudgetStatus(usagePercent: number): BudgetStatus {
  if (usagePercent >= 100) return "OVER";
  if (usagePercent >= 80) return "NEAR";
  return "SAFE";
}

