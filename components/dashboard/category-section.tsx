"use client";

import { useState } from "react";
import { ApiError, type ApiCategory } from "@/lib/api";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

// Properti bagian kategori: daftar kategori dan aksi tambah, ubah nama, serta hapus.
type Props = { categories: ApiCategory[]; onCreate: (input: { name: string; type: ApiCategory["type"] }) => Promise<void>; onRename: (id: string, name: string) => Promise<void>; onDelete: (id: string) => Promise<void> };

// Kelola kategori pengguna; kategori bawaan dilindungi dari penghapusan.
export function CategorySection({ categories, onCreate, onRename, onDelete }: Props) {
  // State dialog form (buka/tutup, kategori yang diubah, isian) dan kategori yang akan dihapus.
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ApiCategory | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<ApiCategory["type"]>("EXPENSE");
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ApiCategory | null>(null);
  // Buka form: kosong untuk kategori baru, atau terisi untuk mengubah nama kategori.
  function begin(category?: ApiCategory) { setEditing(category ?? null); setName(category?.name ?? ""); setType(category?.type ?? "EXPENSE"); setError(""); setOpen(true); }
  // Simpan: mengubah nama bila sedang mengedit, jika tidak membuat kategori baru; error API ditampilkan di form.
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    try { if (editing) await onRename(editing.id, name.trim()); else await onCreate({ name: name.trim(), type }); setOpen(false); }
    catch (cause) { setError(cause instanceof ApiError ? cause.message : "Kategori belum tersimpan. Coba lagi."); }
  }
  // Daftar kategori (warna indikator bergilir), konfirmasi hapus, dan dialog form.
  return <section className="category-section" id="kategori">
    <div className="panel-heading"><div><p className="eyebrow">Pengeluaran dan pemasukan</p><h2>Kategori</h2></div><div className="category-heading-actions"><span className="category-count">{categories.length} kategori</span><button type="button" className="secondary-button" onClick={() => begin()}>+ Tambah</button></div></div>
    {categories.length ? <div className="category-list">{categories.map((category, index) => <article className="category-item" key={category.id}><span className={`category-dot ${["green", "blue", "amber", "violet"][index % 4]}`} /><span className="category-item-name">{category.name}</span><span className="category-type">{category.type === "INCOME" ? "Pemasukan" : "Pengeluaran"}</span><button type="button" onClick={() => begin(category)}>Ubah</button><button type="button" disabled={category.isDefault} title={category.isDefault ? "Kategori bawaan tidak dapat dihapus" : "Hapus kategori"} onClick={() => setDeleteTarget(category)}>Hapus</button></article>)}</div> : <div className="empty-panel-state">Belum ada kategori.</div>}
    {error && !open && <p className="auth-error" role="alert">{error}</p>}
    {deleteTarget && <ConfirmDialog title={`Hapus kategori ${deleteTarget.name}?`} description="Transaksi atau anggaran yang masih memakai kategori ini dapat mencegah penghapusan. Tindakan ini tidak dapat dibatalkan." onClose={() => setDeleteTarget(null)} onConfirm={() => onDelete(deleteTarget.id)} />}
    {open && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}><section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="category-title">
      <div className="modal-heading"><div><p className="eyebrow">Kelola kategori</p><h2 id="category-title">{editing ? "Ubah nama kategori" : "Tambah kategori"}</h2></div><button className="modal-close" type="button" onClick={() => setOpen(false)} aria-label="Tutup">×</button></div>
      <form onSubmit={submit}><label className="form-label">Nama kategori<input value={name} onChange={(event) => setName(event.target.value)} required maxLength={80} placeholder="Contoh: Belanja bulanan" /></label>{!editing && <label className="form-label">Jenis<select value={type} onChange={(event) => setType(event.target.value as ApiCategory["type"])}><option value="EXPENSE">Pengeluaran</option><option value="INCOME">Pemasukan</option></select></label>}{error && <p className="auth-error" role="alert">{error}</p>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setOpen(false)}>Batal</button><button type="submit" className="primary-button">Simpan</button></div></form>
    </section></div>}
  </section>;
}
