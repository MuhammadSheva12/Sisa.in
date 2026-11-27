// Pemformat mata uang Rupiah tanpa desimal (mis. Rp1.500.000).
export const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

// Pemformat angka biasa dengan titik ribuan, dipakai pada kolom input nominal.
export const integerFormat = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

// Ubah angka menjadi teks Rupiah.
export function formatAmount(amount: number) {
  return rupiah.format(amount);
}
