"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ApiError, api, type ApiUser } from "@/lib/api";

// Properti layar autentikasi: callback setelah berhasil masuk/daftar dan pesan bila server tidak terjangkau.
type AuthScreenProps = { onAuthenticated: (user: ApiUser) => void; connectionError?: string };

// Status tiap kolom: belum disentuh, benar, atau salah.
type FieldStatus = "idle" | "valid" | "invalid";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Tentukan status kolom: error dari server selalu menang; error lokal baru tampil setelah kolom disentuh.
function getStatus(value: string, touched: boolean, localError: string, serverError?: string): FieldStatus {
  if (serverError) return "invalid";
  if (localError) return touched ? "invalid" : "idle";
  return value === "" ? "idle" : "valid";
}

// Cari kolom mana yang dimaksud pesan error dari server (null bila pesannya umum).
function fieldFromMessage(message: string): "name" | "email" | null {
  const text = message.toLowerCase();
  if (text.includes("email")) return "email";
  if (text.includes("nama") || text.includes("name")) return "name";
  return null;
}

// Ikon centang hijau atau silang merah di dalam kotak isian.
function StatusIcon({ status }: { status: FieldStatus }) {
  if (status === "idle") return null;
  const valid = status === "valid";
  return (
    <svg className={`field-status ${valid ? "field-status-valid" : "field-status-invalid"}`} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      {valid ? <path d="M8 12.5l2.7 2.7L16 9.8" /> : <path d="M9 9l6 6M15 9l-6 6" />}
    </svg>
  );
}

// Layar masuk dan daftar dalam satu komponen; status mode, isian, loading, dan error dikelola bersama.
export function AuthScreen({ onAuthenticated, connectionError }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [touched, setTouched] = useState({ name: false, email: false, password: false });
  const [serverErrors, setServerErrors] = useState<{ name?: string; email?: string }>({});

  // Pesan kesalahan lokal tiap kolom (kosong berarti benar).
  const nameError = mode === "register"
    ? name.trim() === "" ? "Nama wajib diisi." : name.trim().length < 2 ? "Nama minimal 2 karakter." : ""
    : "";
  const emailError = email.trim() === ""
    ? "Email wajib diisi."
    : !EMAIL_PATTERN.test(email.trim()) ? "Format email belum benar, contoh: nama@gmail.com." : "";
  const passwordError = password === ""
    ? "Kata sandi wajib diisi."
    : mode === "register" && password.length < 8 ? "Kata sandi minimal 8 karakter." : "";

  const nameStatus = getStatus(name, touched.name, nameError, serverErrors.name);
  const emailStatus = getStatus(email, touched.email, emailError, serverErrors.email);
  const passwordStatus = getStatus(password, touched.password, passwordError);

  // Label tombol mengikuti mode dan status pengiriman.
  const submitLabel = submitting
    ? mode === "login" ? "Sedang masuk" : "Membuat akun"
    : mode === "login" ? "Masuk" : "Buat akun";

  // Pindah antara masuk dan daftar, sekaligus membersihkan tanda dan pesan.
  function switchMode() {
    setMode(mode === "login" ? "register" : "login");
    setError("");
    setServerErrors({});
    setTouched({ name: false, email: false, password: false });
  }

  // Kirim form: periksa dulu isian, lalu daftar atau masuk sesuai mode.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setServerErrors({});
    setTouched({ name: true, email: true, password: true });
    if (nameError || emailError || passwordError) return;
    setSubmitting(true);
    try {
      const result = mode === "register"
        ? await api.register({ name, email, password })
        : await api.login({ email, password });
      if (mode === "register") {
        // Tampilkan centang hijau sebentar sebelum masuk ke aplikasi.
        setSuccess(true);
        window.setTimeout(() => onAuthenticated(result.data.user), 1100);
      } else {
        onAuthenticated(result.data.user);
      }
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : "Terjadi kesalahan. Coba lagi.";
      const field = mode === "register" && cause instanceof ApiError ? fieldFromMessage(message) : null;
      if (field === "email") setServerErrors({ email: message });
      else if (field === "name") setServerErrors({ name: message });
      else setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  // Layout dua kolom: kartu autentikasi di kiri, gambar di kanan.
  return (
    <main className="auth-page auth-page-split">
      <div className="auth-split">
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
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {mode === "register" && (
              <label className="form-label">Nama
                <span className="field-wrap">
                  <input
                    value={name}
                    onChange={(event) => { setName(event.target.value); setServerErrors((prev) => ({ ...prev, name: undefined })); }}
                    onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                    className={nameStatus === "valid" ? "is-valid" : undefined}
                    aria-invalid={nameStatus === "invalid"}
                    placeholder="Masukkan nama lengkap"
                    autoComplete="name"
                    minLength={2}
                    maxLength={100}
                    required
                  />
                  <StatusIcon status={nameStatus} />
                </span>
                {nameStatus === "invalid" && <span className="field-message" role="alert">{serverErrors.name || nameError}</span>}
              </label>
            )}

            <label className="form-label">Email
              <span className="field-wrap">
                <input
                  value={email}
                  onChange={(event) => { setEmail(event.target.value); setServerErrors((prev) => ({ ...prev, email: undefined })); }}
                  onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                  className={emailStatus === "valid" ? "is-valid" : undefined}
                  aria-invalid={emailStatus === "invalid"}
                  type="email"
                  placeholder="contoh@gmail.com"
                  autoComplete="email"
                  required
                />
                <StatusIcon status={emailStatus} />
              </span>
              {emailStatus === "invalid" && <span className="field-message" role="alert">{serverErrors.email || emailError}</span>}
            </label>

            <label className="form-label">Kata sandi
              <span className="field-wrap password-field">
                <input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                  className={passwordStatus === "valid" ? "is-valid" : undefined}
                  aria-invalid={passwordStatus === "invalid"}
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  minLength={mode === "register" ? 8 : 1}
                  maxLength={72}
                  required
                />
                <StatusIcon status={passwordStatus} />
                <button className="password-toggle" type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} aria-pressed={showPassword}>
                  {showPassword ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 3l18 18" />
                      <path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2" />
                      <path d="M6.6 6.6A17.4 17.4 0 0 0 2 12s3.6 7 10 7a10.7 10.7 0 0 0 4.4-.9" />
                      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </span>
              {passwordStatus === "invalid" && <span className="field-message" role="alert">{passwordError}</span>}
            </label>

            {success && (
              <div className="auth-success" role="status">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M8 12.5l2.7 2.7L16 9.8" />
                </svg>
                <span><strong>Akun berhasil dibuat.</strong> Sedang masuk ke aplikasi…</span>
              </div>
            )}
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="primary-button auth-submit" type="submit" disabled={submitting || success} aria-busy={submitting}>
              {submitting && <span className="auth-spinner" aria-hidden="true" />}
              <span>{submitLabel}</span>
            </button>
          </form>
          <p className="auth-switch">{mode === "login" ? "Belum punya akun?" : "Sudah punya akun?"}{" "}<button type="button" onClick={switchMode}>{mode === "login" ? "Daftar" : "Masuk"}</button></p>
          <p className="auth-private">Data akun dan transaksi disimpan di database pribadi milikmu.</p>
        </section>

        <aside className="auth-visual" aria-hidden="true">
          <Image src="/illustrations/auth-side.jpg" alt="" fill sizes="50vw" priority />
        </aside>
      </div>
    </main>
  );
}