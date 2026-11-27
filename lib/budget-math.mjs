// Hitung sisa anggaran yang boleh dipakai per hari: sisa negatif dianggap 0 dan hasil dibulatkan ke bawah.
// File .mjs agar bisa dipakai bersama oleh frontend dan pengujian backend.
export function getRemainingPerDay(remaining, daysLeft) {
  if (daysLeft <= 0) return 0;
  return Math.floor(Math.max(0, remaining) / daysLeft);
}
