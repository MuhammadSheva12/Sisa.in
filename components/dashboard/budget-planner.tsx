"use client";

import { useMemo, useState } from "react";
import { formatAmount, integerFormat } from "@/lib/currency";
import { ApiError, type ApiBudget, type ApiCategory } from "@/lib/api";
import { getRemainingPerDay } from "@/lib/budget-math.mjs";
import { unlockTransactionSound } from "@/lib/feedback";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

// Properti perencana anggaran: bulan aktif, daftar anggaran, kategori, serta aksi simpan dan hapus.
type Props = { month: string; budgets: ApiBudget[]; categories: ApiCategory[]; onSave: (input: { categoryId: string; month: string; amount: number }) => Promise<void>; onDelete: (id: string) => Promise<void> };
// Teks status anggaran yang tampil di layar.
const statusCopy = { SAFE: "Aman", NEAR: "Mendekati batas", OVER: "Melewati batas" };

// Perencana anggaran: tampilkan batas bulanan per kategori dan estimasi sisa budget per hari.
export function BudgetPlanner({ month, budgets, categories, onSave, onDelete }: Props) {
  // State dialog form (buka/tutup, anggaran yang diubah, isian) dan anggaran yang akan dihapus.
  const [editing, setEditing] = useState<ApiBudget | null>(null);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ApiBudget | null>(null);
  // Hanya kategori pengeluaran yang bisa diberi anggaran.
  const expenseCategories = useMemo(() => categories.filter((item) => item.type === "EXPENSE"), [categories]);
  // Total sisa anggaran (nilai negatif dianggap 0) dan jumlah hari tersisa di bulan ini, termasuk hari ini.
  const remaining = budgets.reduce((sum, item) => sum + Math.max(0, item.remaining), 0);
  const now = new Date();
  const daysLeft = month === now.toLocaleDateString("sv-SE").slice(0, 7) ? new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1 : new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
  // Perkiraan laju belanja per hari; setoran tabungan dicatat terpisah di bagian Tabungan.
  const daily = getRemainingPerDay(remaining, daysLeft);

  // Buka form: isi dari anggaran yang diubah, atau pilih kategori pertama yang belum punya anggaran.
  function beginEdit(item?: ApiBudget) {
    setEditing(item ?? null);
    setCategoryId(item?.category.id ?? expenseCategories.find((category) => !budgets.some((budget) => budget.category.id === category.id))?.id ?? expenseCategories[0]?.id ?? "");
    setAmount(item ? integerFormat.format(item.amount) : "");
    setError("");
    setOpen(true);
  }

  // Validasi nominal lalu simpan; error API ditampilkan di form.
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(amount.replace(/\D/g, ""));
    if (!categoryId || !Number.isSafeInteger(value) || value <= 0) { setError("Pilih kategori dan isi anggaran lebih dari Rp0."); return; }
    unlockTransactionSound();
    try { await onSave({ categoryId, month, amount: value }); setOpen(false); }
    catch (cause) { setError(cause instanceof ApiError ? cause.message : "Anggaran belum tersimpan. Coba lagi."); }
  }

  // Panel anggaran: ringkasan estimasi harian, daftar anggaran, dialog hapus, dan dialog form.
  return <section className="panel budget-panel budget-planner" id="anggaran">
    {/* Judul panel dan tombol atur anggaran (nonaktif bila semua kategori sudah punya anggaran) */}
    <div className="panel-heading"><div><p className="eyebrow">Perencanaan bulanan</p><h2>Budget Planner</h2><p className="budget-explainer">Terpakai ÷ batas = persentase. Peringatan mulai 80%; 100% berarti batas terlewati.</p></div><button type="button" className="secondary-button" onClick={() => beginEdit()} disabled={!expenseCategories.length || budgets.length >= expenseCategories.length}>+ Atur anggaran</button></div>
    {/* Estimasi sisa budget per hari */}
    <div className="safe-spend"><span className="safe-icon" aria-hidden="true">✓</span><span className="safe-copy">Rata-rata sisa budget per hari<small>Estimasi dari sisa budget ÷ {daysLeft} hari (termasuk hari ini); bukan setoran tabungan.</small></span><strong>{formatAmount(daily)}</strong></div>
    {/* Daftar anggaran dengan bilah progres, atau pesan kosong */}
    {budgets.length ? <div className="budget-list">{budgets.map((item) => {
      const width = Math.min(100, item.usagePercent);
      const tone = item.status === "OVER" ? "over" : item.status === "NEAR" ? "near" : "safe";
      return <article className="budget-row" key={item.id}>
        <div className="budget-row-head"><div className="budget-name"><span className={`category-dot ${tone}`} />{item.category.name}</div><span className={`budget-status ${tone}`}>{statusCopy[item.status]} · {item.usagePercent}%</span></div>
        <div className="progress-track" role="progressbar" aria-label={`Penggunaan budget ${item.category.name}`} aria-valuenow={width} aria-valuemin={0} aria-valuemax={100}><span className={`progress-fill ${tone}`} style={{ width: `${width}%` }} /></div>
        <div className="budget-figures"><span>Terpakai {formatAmount(item.spent)} dari {formatAmount(item.amount)}</span><strong>{item.remaining >= 0 ? `Sisa ${formatAmount(item.remaining)}` : `Lebih ${formatAmount(Math.abs(item.remaining))}`}</strong></div>
        <div className="budget-row-actions"><button type="button" onClick={() => beginEdit(item)}>Ubah</button><button type="button" onClick={() => setDeleteTarget(item)}>Hapus</button></div>
      </article>;
    })}</div> : <div className="budget-empty-state"><strong>Belum ada budget bulan ini</strong><p>Tentukan batas pengeluaran per kategori, lalu pantau pemakaian dan sisa anggaranmu.</p><button className="budget-empty-action" type="button" onClick={() => beginEdit()}>Atur budget pertama</button></div>}
    {/* Konfirmasi hapus anggaran */}
    {deleteTarget && <ConfirmDialog title={`Hapus budget ${deleteTarget.category.name}?`} description={`Batas bulan ${month} akan dihapus. Data transaksi tetap tersimpan.`} onClose={() => setDeleteTarget(null)} onConfirm={async () => { unlockTransactionSound(); await onDelete(deleteTarget.id); }} />}
    {/* Dialog form tambah/ubah anggaran */}
    {open && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}><section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="budget-form-title">
      <div className="modal-heading"><div><p className="eyebrow">{month}</p><h2 id="budget-form-title">{editing ? "Ubah anggaran" : "Atur anggaran"}</h2></div><button className="modal-close" type="button" onClick={() => setOpen(false)} aria-label="Tutup">×</button></div>
      <form onSubmit={submit}><label className="form-label">Kategori pengeluaran<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} required>{expenseCategories.map((category) => <option key={category.id} value={category.id} disabled={!editing && budgets.some((budget) => budget.category.id === category.id)}>{category.name}{!editing && budgets.some((budget) => budget.category.id === category.id) ? " (sudah diatur)" : ""}</option>)}</select></label>
        <label className="form-label">Batas anggaran (Rp)<input inputMode="numeric" value={amount} onChange={(event) => { const digits = event.target.value.replace(/\D/g, ""); setAmount(digits ? integerFormat.format(Number(digits)) : ""); }} placeholder="0" required /></label>
        {error && <p className="auth-error" role="alert">{error}</p>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setOpen(false)}>Batal</button><button className="primary-button" type="submit">Simpan budget</button></div>
      </form>
    </section></div>}
  </section>;
}
