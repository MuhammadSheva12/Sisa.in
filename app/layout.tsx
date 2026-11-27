import type { Metadata } from "next";
import "./globals.css";

// Judul dan deskripsi halaman untuk tab browser dan mesin pencari.
export const metadata: Metadata = {
  title: "Sisa.in — Atur uang, lebih tenang",
  description: "Catat pemasukan, kendalikan pengeluaran, dan rencanakan anggaran bulananmu.",
};

// Kerangka HTML dasar semua halaman (bahasa Indonesia).
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
