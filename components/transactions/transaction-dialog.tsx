"use client";

import { FormEvent, useEffect, useState } from "react";
import { integerFormat } from "@/lib/currency";
import { ApiError, type ApiCategory, type ApiTransaction } from "@/lib/api";
import { playTransactionSound, unlockTransactionSound } from "@/lib/feedback";

// Properti dialog transaksi; initialTransaction diisi saat mengubah transaksi yang sudah ada.
type TransactionDialogProps = {
  open: boolean;
  categories: ApiCategory[];
  initialTransaction?: ApiTransaction | null;
  onClose: () => void;
  onCreate: (transaction: { categoryId: string; type: ApiTransaction["type"]; amount: number; date: string; note: string }) => Promise<void>;
};

// Form tambah/ubah transaksi: nominal diformat dengan titik ribuan lalu diubah kembali menjadi angka bulat sebelum disimpan.
export function TransactionDialog({ open, categories, initialTransaction = null, onClose, onCreate }: TransactionDialogProps) {
  // State form, diisi dari transaksi lama bila mode ubah.
  const [amountInput, setAmountInput] = useState(initialTransaction ? integerFormat.format(initialTransaction.amount) : "");
  const [title, setTitle] = useState(initialTransaction?.note ?? "");
  const [date, setDate] = useState(initialTransaction?.date.slice(0, 10) ?? new Date().toLocaleDateString("sv-SE"));
  const [type, setType] = useState<ApiTransaction["type"]>(initialTransaction?.type ?? "EXPENSE");
  const [formError, setFormError] = useState("");
  // Kategori yang ditawarkan mengikuti jenis transaksi yang dipilih (pengeluaran atau pemasukan).
  const expenseCategories = categories.filter((category) => category.type === "EXPENSE");
  const incomeCategories = categories.filter((category) => category.type === "INCOME");
  const availableCategories = type === "INCOME" ? incomeCategories : expenseCategories;
  const [categoryId, setCategoryId] = useState(initialTransaction?.category.id ?? availableCategories[0]?.id ?? "");
  // Bila kategori terpilih tidak cocok dengan jenis saat ini, otomatis pakai kategori pertama yang tersedia.
  const selectedCategoryId = availableCategories.some((category) => category.id === categoryId)
    ? categoryId
    : availableCategories[0]?.id ?? "";

  // Tekan Escape untuk menutup dialog selama dialog terbuka.
  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose, open]);

  // Validasi isian, simpan lewat onCreate, lalu putar suara untuk transaksi baru; error API ditampilkan di form.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const data = new FormData(event.currentTarget);
    const transactionTitle = String(data.get("title") ?? "").trim();
    const amount = Number(String(data.get("amount") ?? "").replace(/\D/g, ""));
    const selectedCategoryId = String(data.get("categoryId"));
    // Aktifkan audio saat ada interaksi pengguna; suara baru diputar setelah penyimpanan berhasil.
    const soundContext = unlockTransactionSound();

    if (!transactionTitle || !Number.isSafeInteger(amount) || amount <= 0) return;

    try {
      await onCreate({
        categoryId: selectedCategoryId,
        type,
        amount,
        date: String(data.get("date") ?? date),
        note: transactionTitle,
      });
      if (!initialTransaction) playTransactionSound(soundContext);
      setAmountInput("");
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : "Transaksi belum berhasil disimpan. Coba lagi.");
    }
  }

  // Dialog tidak dirender saat tertutup.
  if (!open) return null;

  return (
    // Klik pada latar gelap menutup dialog.
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="form-title">
        <div className="modal-heading"><div><p className="eyebrow">Catat sekarang</p><h2 id="form-title">Tambah transaksi</h2></div><button className="modal-close" type="button" onClick={onClose} aria-label="Tutup">×</button></div>
        <form onSubmit={handleSubmit}>
          <label className="form-label">Jenis transaksi<select name="type" value={type} onChange={(event) => {
            const nextType = event.target.value as ApiTransaction["type"];
            setType(nextType);
            setCategoryId((nextType === "INCOME" ? incomeCategories : expenseCategories)[0]?.id ?? "");
          }}><option value="EXPENSE">Pengeluaran</option><option value="INCOME">Pemasukan</option></select></label>
          <label className="form-label">Nama transaksi<input name="title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Contoh: Makan siang" required maxLength={80} autoFocus /></label>
          <div className="form-row">
            <label className="form-label">Jumlah (Rp)<input
              name="amount"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              value={amountInput}
              onChange={(event) => {
                const digits = event.target.value.replace(/\D/g, "");
                setAmountInput(digits ? integerFormat.format(Number(digits)) : "");
              }}
              aria-describedby="amount-hint"
              required
            /></label>
            <label className="form-label">Kategori<select name="categoryId" value={selectedCategoryId} onChange={(event) => setCategoryId(event.target.value)} required>{availableCategories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
          </div>
          <label className="form-label">Tanggal transaksi<input name="date" type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label>
          {formError && <p className="auth-error" role="alert">{formError}</p>}
          <div className="modal-actions"><button className="secondary-button" type="button" onClick={onClose}>Batal</button><button className="primary-button" type="submit">{initialTransaction ? "Simpan perubahan" : "Simpan transaksi"}</button></div>
          <p className="form-hint" id="amount-hint">Titik pemisah ribuan ditambahkan otomatis. Data tersimpan ke database.</p>
        </form>
      </section>
    </div>
  );
}
