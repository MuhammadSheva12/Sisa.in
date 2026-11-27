"use client";

import { useEffect, useId, useRef, useState } from "react";

// Properti dialog konfirmasi: judul, penjelasan, label tombol, aksi saat dikonfirmasi, dan penutup dialog.
type ConfirmDialogProps = {
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
};

// Dialog konfirmasi penghapusan: butuh pilihan eksplisit dan tetap terbuka (menampilkan error) bila permintaan hapus gagal.
export function ConfirmDialog({ title, description, confirmLabel = "Hapus", onConfirm, onClose }: ConfirmDialogProps) {
  // ID unik untuk menghubungkan judul dan deskripsi dengan dialog (aksesibilitas pembaca layar).
  const titleId = useId();
  const descriptionId = useId();
  // Ref tombol Batal (fokus awal yang aman) serta salinan terbaru onClose dan status pending agar listener Escape tidak memakai nilai usang.
  const cancelRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef(onClose);
  const pendingRef = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  // Sinkronkan salinan onClose dan status pending ke ref setiap kali berubah.
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  // Saat dialog terbuka: fokus ke tombol Batal dan izinkan Escape menutup (kecuali sedang menghapus).
  useEffect(() => { pendingRef.current = pending; }, [pending]);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelRef.current?.focus();
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !pendingRef.current) closeRef.current();
    }
    window.addEventListener("keydown", closeOnEscape);
    // Saat ditutup: lepas listener dan kembalikan fokus keyboard ke tombol yang membuka dialog.
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  // Jalankan aksi hapus; sukses menutup dialog, gagal menampilkan pesan error di dalam dialog.
  async function confirm() {
    setPending(true);
    setError("");
    try {
      await onConfirm();
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Data belum berhasil dihapus. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    // Klik pada latar gelap menutup dialog (selama tidak sedang memproses).
    <div className="modal-backdrop confirm-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !pending) onClose(); }}>
      <section className="transaction-modal confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId}>
        <div className="modal-heading"><div><p className="eyebrow">Konfirmasi penghapusan</p><h2 id={titleId}>{title}</h2></div></div>
        <p className="confirm-description" id={descriptionId}>{description}</p>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button className="secondary-button" type="button" ref={cancelRef} onClick={onClose} disabled={pending}>Batal</button>
          <button className="danger-button" type="button" onClick={() => void confirm()} disabled={pending}>{pending ? "Menghapus…" : confirmLabel}</button>
        </div>
      </section>
    </div>
  );
}
