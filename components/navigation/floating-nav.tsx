"use client";

import { useEffect, useRef, useState } from "react";

// Properti navigasi: menu yang sedang aktif dan fungsi untuk berpindah bagian.
type FloatingNavProps = {
  activeNav: string;
  onNavigate: (id: string) => void;
};

// Daftar menu navigasi: id mengacu pada id bagian di halaman.
const items = [
  { id: "ringkasan", label: "Ringkasan" },
  { id: "transaksi", label: "Transaksi" },
  { id: "anggaran", label: "Anggaran" },
  { id: "tabungan", label: "Tabungan" },
  { id: "kategori", label: "Kategori" },
];

// Navigasi kapsul melayang: disembunyikan saat membaca ke bawah dan muncul lagi saat scroll ke atas.
export function FloatingNav({ activeNav, onNavigate }: FloatingNavProps) {
  // navRef untuk mendeteksi fokus keyboard di dalam navigasi; visible menentukan tampil atau tersembunyi.
  const navRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(true);

  // Pantau arah scroll untuk menampilkan atau menyembunyikan navigasi.
  useEffect(() => {
    let previousScrollY = window.scrollY;
    function updateVisibility() {
      const currentScrollY = window.scrollY;
      const scrollDelta = currentScrollY - previousScrollY;

      // Tetap tampil bila fokus keyboard ada di dalamnya, di dekat atas halaman, atau saat scroll ke atas; sembunyi saat scroll ke bawah.
      const keyboardFocusInsideNav = navRef.current?.contains(document.activeElement) ?? false;
      if (keyboardFocusInsideNav || currentScrollY < 120 || scrollDelta < -4) setVisible(true);
      else if (scrollDelta > 4 && currentScrollY > 180) setVisible(false);
      previousScrollY = currentScrollY;
    }

    window.addEventListener("scroll", updateVisibility, { passive: true });
    // Hentikan pemantauan scroll saat komponen dilepas.
    return () => window.removeEventListener("scroll", updateVisibility);
  }, []);

  // Saat tersembunyi, tautan dikeluarkan dari urutan Tab agar tidak bisa difokus.
  return (
    <nav ref={navRef} className={`floating-nav ${visible ? "" : "floating-nav-hidden"}`} aria-label="Navigasi utama" aria-hidden={!visible}>
      {items.map((item) => <a
        className={`nav-item ${activeNav === item.id ? "active" : ""}`}
        href={`#${item.id}`}
        key={item.id}
        onClick={(event) => { event.preventDefault(); onNavigate(item.id); }}
        aria-current={activeNav === item.id ? "page" : undefined}
        tabIndex={visible ? 0 : -1}
      >{item.label}</a>)}
    </nav>
  );
}
