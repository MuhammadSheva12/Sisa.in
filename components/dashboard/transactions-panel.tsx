"use client";

import { useState } from "react";
import Image from "next/image";
import { formatAmount } from "@/lib/currency";
import type { ApiCategory, ApiTransaction, ApiTransactionFilters } from "@/lib/api";
import { TransactionDetailsDialog } from "@/components/transactions/transaction-details-dialog";
import { ApiError } from "@/lib/api";
import { unlockTransactionSound } from "@/lib/feedback";

// Properti panel transaksi: data, filter aktif, info halaman, dan aksi filter, muat lebih banyak, ubah, serta hapus.
type TransactionsPanelProps = {
  transactions: ApiTransaction[];
  categories: ApiCategory[];
  filters: ApiTransactionFilters;
  total: number;
  page: number;
  totalPages: number;
  onFilterChange: (filters: ApiTransactionFilters) => Promise<void>;
  onLoadMore: () => Promise<void>;
  onEdit: (transaction: ApiTransaction) => void;
  onDelete: (transaction: ApiTransaction) => Promise<void>;
};

// Panel riwayat transaksi: filter, paginasi, dan dialog rincian dalam satu bagian dasbor.
export function TransactionsPanel({ transactions, categories, filters, total, page, totalPages, onFilterChange, onLoadMore, onEdit, onDelete }: TransactionsPanelProps) {
  // State transaksi yang dibuka rinciannya, pesan error, dan indikator proses memuat.
  const [selectedTransaction, setSelectedTransaction] = useState<ApiTransaction | null>(null);
  const [actionError, setActionError] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  const [filtering, setFiltering] = useState(false);
  // Apakah ada filter aktif; kategori yang ditawarkan mengikuti jenis transaksi yang difilter.
  const hasActiveFilters = Object.values(filters).some(Boolean);
  const visibleCategories = filters.type ? categories.filter((category) => category.type === filters.type) : categories;
  // Filter sudah diterapkan di server, jadi daftar yang tampil sama persis dengan data yang diterima.
  const visibleTransactions = transactions;

  // Terapkan filter lewat server dan tampilkan error bila gagal.
  async function applyFilters(next: ApiTransactionFilters) {
    // Tolak rentang tanggal terbalik sebelum dikirim ke API.
    if (next.from && next.to && next.from > next.to) {
      setActionError("Tanggal awal harus sama dengan atau sebelum tanggal akhir.");
      return;
    }
    setFiltering(true);
    setActionError("");
    try { await onFilterChange(next); }
    catch (cause) { setActionError(cause instanceof ApiError ? cause.message : "Filter belum berhasil diterapkan."); }
    finally { setFiltering(false); }
  }

  // Tambahkan halaman berikutnya dari server agar riwayat panjang tidak dimuat sekaligus.
  async function loadMore() {
    setLoadingMore(true);
    setActionError("");
    try { await onLoadMore(); }
    catch (cause) { setActionError(cause instanceof ApiError ? cause.message : "Riwayat lama belum berhasil dimuat."); }
    finally { setLoadingMore(false); }
  }

  // Panel: pesan error, filter, tabel transaksi (atau keadaan kosong), tombol muat lebih banyak, dan dialog rincian.
  return (
    <section className="panel transactions-panel" id="transaksi">
      {actionError && <p className="auth-error" role="alert">{actionError}</p>}
      <div className="panel-heading transaction-heading">
        <div><p className="eyebrow">Aktivitas terbaru</p><h2>Transaksi</h2></div>
        <div className="transaction-actions">
          <span className="recent-count">{transactions.length} dari {total}</span>
        </div>
      </div>
      {/* Filter jenis, kategori, dan rentang tanggal */}
      <div className="transaction-filters" aria-label="Filter riwayat transaksi">
        <label className="transaction-filter-field"><span>Jenis</span><select className="filter-select" disabled={filtering} value={filters.type ?? "ALL"} onChange={(event) => { const type = event.target.value === "ALL" ? undefined : event.target.value as ApiTransaction["type"]; void applyFilters({ ...filters, type, categoryId: undefined }); }}><option value="ALL">Semua jenis</option><option value="INCOME">Pemasukan</option><option value="EXPENSE">Pengeluaran</option></select></label>
        <label className="transaction-filter-field"><span>Kategori</span><select className="filter-select" disabled={filtering} value={filters.categoryId ?? ""} onChange={(event) => void applyFilters({ ...filters, categoryId: event.target.value || undefined })}><option value="">Semua kategori</option>{visibleCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label className="transaction-filter-field"><span>Dari tanggal</span><input className="filter-select" disabled={filtering} type="date" value={filters.from ?? ""} onChange={(event) => void applyFilters({ ...filters, from: event.target.value || undefined })} /></label>
        <label className="transaction-filter-field"><span>Sampai tanggal</span><input className="filter-select" disabled={filtering} type="date" value={filters.to ?? ""} onChange={(event) => void applyFilters({ ...filters, to: event.target.value || undefined })} /></label>
      </div>
      {filtering ? <p className="transaction-filter-status" role="status">Memuat transaksi sesuai filter…</p> : visibleTransactions.length ? <>
        <div className="transaction-table-head"><span>Nama transaksi</span><span>Kategori</span><span>Tanggal</span><span>Jumlah</span></div>
        <div className="transaction-list">
          {visibleTransactions.map((transaction) => <article className="transaction-row" key={transaction.id}>
            <button className="transaction-name" type="button" onClick={() => setSelectedTransaction(transaction)} aria-label={`Lihat detail ${transaction.note || transaction.category.name}`}>
              <span className={`transaction-mark ${transaction.type.toLowerCase()}`} aria-hidden="true">{transaction.type === "INCOME" ? "↓" : "↑"}</span><strong>{transaction.note || transaction.category.name}</strong>
            </button>
            <span className="transaction-category">{transaction.category.name}</span>
            <span className="transaction-date">{new Date(`${transaction.date.slice(0, 10)}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span>
            <strong className={`transaction-amount ${transaction.type.toLowerCase()}`}>{transaction.type === "INCOME" ? "+" : "−"}{formatAmount(transaction.amount)}</strong>
          </article>)}
        </div>
        {page < totalPages && <div className="transaction-load-more"><button className="secondary-button" type="button" disabled={loadingMore} onClick={() => void loadMore()}>{loadingMore ? "Memuat riwayat…" : "Muat transaksi lebih lama"}</button></div>}
      </> : <div className="empty-state"><Image src="/illustrations/empty-ledger.svg" width={138} height={99} alt="" /><span>{filtering ? "Memuat transaksi…" : hasActiveFilters ? "Tidak ada transaksi yang cocok dengan filter ini." : "Belum ada transaksi."}</span>{hasActiveFilters && !filtering && <button type="button" onClick={() => void applyFilters({})}>Hapus filter</button>}</div>}
      <TransactionDetailsDialog transaction={selectedTransaction} onClose={() => setSelectedTransaction(null)} onEdit={(transaction) => { setSelectedTransaction(null); onEdit(transaction); }} onDelete={async (transaction) => { unlockTransactionSound(); await onDelete(transaction); setSelectedTransaction(null); setActionError(""); }} />
    </section>
  );
}
