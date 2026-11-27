"use client";

import { useEffect, useState } from "react";
import { formatAmount } from "@/lib/currency";
import type { ApiTransaction } from "@/lib/api";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

// Properti dialog rincian: transaksi terpilih (null = tertutup) dan aksi tutup, ubah, serta hapus.
type TransactionDetailsDialogProps = {
  transaction: ApiTransaction | null;
  onClose: () => void;
  onEdit: (transaction: ApiTransaction) => void;
  onDelete: (transaction: ApiTransaction) => Promise<void>;
};

// Format tanggal dan jam dalam bahasa Indonesia.
const dateTimeFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeStyle: "short",
});

// Tampilkan rincian transaksi terpilih; penghapusan harus lewat dialog konfirmasi di dalam aplikasi.
export function TransactionDetailsDialog({ transaction, onClose, onEdit, onDelete }: TransactionDetailsDialogProps) {
  // Apakah dialog konfirmasi hapus sedang terbuka.
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // Tekan Escape untuk menutup dialog rincian.
  useEffect(() => {
    if (!transaction) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose, transaction]);

  // Tidak ada transaksi terpilih berarti dialog tidak ditampilkan.
  if (!transaction) return null;

  // Nilai turunan untuk tampilan: jenis, nama, tanggal transaksi, dan waktu pencatatan.
  const isIncome = transaction.type === "INCOME";
  const name = transaction.note || transaction.category.name;
  const transactionDate = new Date(`${transaction.date.slice(0, 10)}T00:00:00`);
  const recordedDate = new Date(transaction.createdAt);

  return (
    // Klik pada latar gelap menutup dialog.
    <div className="modal-backdrop details-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="transaction-modal details-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-details-title">
        <div className="modal-heading">
          <div><p className="eyebrow">Rincian transaksi</p><h2 id="transaction-details-title">{name}</h2></div>
          <button className="modal-close" type="button" onClick={onClose} aria-label="Tutup detail">×</button>
        </div>
        <strong className={`details-amount ${isIncome ? "income" : "expense"}`}>{isIncome ? "+" : "−"}{formatAmount(transaction.amount)}</strong>
        <dl className="details-list">
          <div><dt>Jenis</dt><dd>{isIncome ? "Pemasukan" : "Pengeluaran"}</dd></div>
          <div><dt>Kategori</dt><dd>{transaction.category.name}</dd></div>
          <div><dt>Tanggal transaksi</dt><dd>{dateTimeFormat.format(transactionDate)}</dd></div>
          <div><dt>Dicatat pada</dt><dd>{dateTimeFormat.format(recordedDate)}</dd></div>
        </dl>
        <div className="details-actions"><button className="secondary-button" type="button" onClick={() => setConfirmingDelete(true)}>Hapus</button><button className="secondary-button" type="button" onClick={() => onEdit(transaction)}>Ubah</button><button className="primary-button" type="button" onClick={onClose}>Tutup</button></div>
      </section>
      {confirmingDelete && <ConfirmDialog title="Hapus transaksi ini?" description={`${name} · ${formatAmount(transaction.amount)}. Tindakan ini tidak dapat dibatalkan.`} onClose={() => setConfirmingDelete(false)} onConfirm={() => onDelete(transaction)} />}
    </div>
  );
}
