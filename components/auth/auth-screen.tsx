"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ApiError, api, type ApiUser } from "@/lib/api";

// Properti layar autentikasi: callback setelah berhasil masuk/daftar dan pesan bila server tidak terjangkau.
type AuthScreenProps = { onAuthenticated: (user: ApiUser) => void; connectionError?: string };

// Layar masuk dan daftar dalam satu komponen; status mode, isian, loading, dan error dikelola bersama.
export function AuthScreen({ onAuthenticated, connectionError }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Label tombol mengikuti mode dan status pengiriman.
  const submitLabel = submitting
    ? mode === "login" ? "Sedang masuk" : "Membuat akun"
    : mode === "login" ? "Masuk" : "Buat akun";

  // Kirim form: daftar atau masuk sesuai mode; sukses memberi tahu halaman utama, gagal menampilkan pesan.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const result = mode === "register"
        ? await api.register({ name, email, password })
        : await api.login({ email, password });
      onAuthenticated(result.data.user);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  // Kartu autentikasi: logo, ilustrasi, judul, form, dan tombol pindah mode.
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand auth-brand" href="/" aria-label="Sisa.in">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>sisa<span className="brand-dot">.</span>in</span>
        </Link>
        <Image className="auth-illustration" src="/illustrations/monthly-plan.svg" width={130} height={90} alt="" priority />
        <p className="eyebrow">Keuanganmu, di satu tempat</p>
        <h1>{mode === "login" ? "Selamat datang kembali" : "Mulai catat keuanganmu"}</h1>
        <p className="auth-intro">{mode === "login" ? "Masuk untuk melihat ringkasan dan transaksi milikmu." : "Buat akun untuk menyimpan transaksi dengan aman."}</p>
        {connectionError && <div className="auth-connection" role="status"><strong>Belum terhubung ke server</strong><span>{connectionError}</span><small>Jalankan PostgreSQL dan backend, lalu perbarui halaman.</small></div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "register" && <label className="form-label">Nama<input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" minLength={2} maxLength={100} required /></label>}
          <label className="form-label">Email<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="email" required /></label>
          <label className="form-label">Kata sandi<input value={password} onChange={(event) => setPassword(event.target.value)} type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "register" ? 8 : 1} maxLength={72} required /></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={submitting} aria-busy={submitting}>
            {submitting && <span className="auth-spinner" aria-hidden="true" />}
            <span>{submitLabel}</span>
          </button>
        </form>
        <p className="auth-switch">{mode === "login" ? "Belum punya akun?" : "Sudah punya akun?"}{" "}<button type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>{mode === "login" ? "Daftar" : "Masuk"}</button></p>
        <p className="auth-private">Data akun dan transaksi disimpan di database pribadi milikmu.</p>
      </section>
    </main>
  );
}
