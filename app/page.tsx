"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AuthScreen } from "@/components/auth/auth-screen";
import { CashflowPanel } from "@/components/dashboard/cashflow-panel";
import { CategorySection } from "@/components/dashboard/category-section";
import { SavingsSection } from "@/components/dashboard/savings-section";
import { BudgetPlanner } from "@/components/dashboard/budget-planner";
import { SummarySection } from "@/components/dashboard/summary-section";
import { TransactionsPanel } from "@/components/dashboard/transactions-panel";
import { FloatingNav } from "@/components/navigation/floating-nav";
import { TransactionDialog } from "@/components/transactions/transaction-dialog";
import {
  TransactionAlert,
  type TransactionAlertData,
} from "@/components/transactions/transaction-alert";
import {
  ApiError,
  api,
  type ApiBudget,
  type ApiCategory,
  type ApiDashboardSummary,
  type ApiSavingsGoal,
  type ApiTransaction,
  type ApiTransactionFilters,
  type ApiUser,
} from "@/lib/api";
import { formatAmount } from "@/lib/currency";
import {
  isNotificationSoundEnabled,
  playTransactionSound,
  saveNotificationSoundPreference,
  unlockTransactionSound,
} from "@/lib/feedback";

// Status halaman: menentukan layar yang tampil (memuat, belum masuk, server tidak terjangkau, siap, atau error).
type PageStatus =
  | "loading"
  | "signed-out"
  | "unavailable"
  | "loading-data"
  | "ready"
  | "error";

// Ambil maksimal dua huruf awal nama untuk avatar profil (mis. "Sheva Adyaksa" menjadi "SA").
function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

// Komponen utama: memegang seluruh state dasbor setelah login dan memuat ulang data terkait setelah aksi pengguna.
export default function Home() {
  // State status layar, akun, dan data dari API.
  const [status, setStatus] = useState<PageStatus>("loading");
  const [user, setUser] = useState<ApiUser | null>(null);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [transactions, setTransactions] = useState<ApiTransaction[]>([]);
  const [transactionMeta, setTransactionMeta] = useState({
    page: 1,
    limit: 100,
    total: 0,
    totalPages: 0,
  });
  const [transactionFilters, setTransactionFilters] =
    useState<ApiTransactionFilters>({});
  const [summary, setSummary] = useState<ApiDashboardSummary | null>(null);
  const [budgets, setBudgets] = useState<ApiBudget[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<ApiSavingsGoal[]>([]);
  const [connectionError, setConnectionError] = useState("");
  // State dialog, menu profil, suara, menu aktif, dan notifikasi.
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<ApiTransaction | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeNav, setActiveNav] = useState("ringkasan");
  const [notice, setNotice] = useState<TransactionAlertData | null>(null);
  // Bulan aktif (YYYY-MM) dan label tanggal diisi setelah mount agar tidak berbeda dengan hasil render server.
  const [month, setMonth] = useState("");
  const [dateLabel, setDateLabel] = useState("");
  // Ref area menu profil (untuk deteksi klik di luar) dan timer notifikasi yang sedang berjalan.
  const profileRef = useRef<HTMLDivElement>(null);
  const noticeTimer = useRef<number | null>(null);
  // Anggaran yang diperingatkan: prioritaskan yang sudah melewati batas, lalu yang mendekati batas.
  const budgetAlert =
    budgets.find((budget) => budget.status === "OVER") ??
    budgets.find((budget) => budget.status === "NEAR");

  // Tampilkan notifikasi selama 5 detik; notifikasi baru menggantikan yang lama dan timernya diulang.
  function showNotice(alert: TransactionAlertData) {
    if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current);
    setNotice(alert);
    noticeTimer.current = window.setTimeout(() => {
      setNotice((current) => (current?.id === alert.id ? null : current));
      noticeTimer.current = null;
    }, 5000);
  }

  // Notifikasi untuk aksi selain transaksi (anggaran, tabungan, dll.) sekaligus memutar suara.
  function showActionNotice(label: string, message: string, details?: string) {
    showNotice({ id: Date.now(), kind: "action", label, message, details });
    void playTransactionSound(unlockTransactionSound());
  }

  // Bersihkan timer notifikasi saat komponen dilepas.
  useEffect(
    () => () => {
      if (noticeTimer.current !== null)
        window.clearTimeout(noticeTimer.current);
    },
    [],
  );

  // Isi bulan berjalan dan label tanggal setelah mount, lalu perbarui tiap menit agar tetap benar saat lewat tengah malam.
  useEffect(() => {
    function updateDate() {
      const now = new Date();
      setMonth(now.toLocaleDateString("sv-SE").slice(0, 7));
      setDateLabel(
        new Intl.DateTimeFormat("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(now),
      );
    }
    const timer = window.setTimeout(updateDate, 0);
    const interval = window.setInterval(updateDate, 60_000);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
    };
  }, []);

  // Baca preferensi suara dari localStorage setelah mount (localStorage tidak ada saat render di server).
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    setSoundEnabled(isNotificationSoundEnabled());
  }, []);

  // Nyalakan atau matikan suara notifikasi dan simpan pilihannya di browser.
  function toggleNotificationSound() {
    const nextValue = !soundEnabled;
    setSoundEnabled(nextValue);
    saveNotificationSoundPreference(nextValue);
    if (nextValue) unlockTransactionSound();
  }

  // Saat menu profil terbuka: tutup bila klik di luar menu atau menekan Escape.
  useEffect(() => {
    if (!profileOpen) return;
    function closeProfile(event: PointerEvent) {
      if (!profileRef.current?.contains(event.target as Node))
        setProfileOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setProfileOpen(false);
    }
    document.addEventListener("pointerdown", closeProfile);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeProfile);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileOpen]);

  // Muat semua data akun sekaligus (paralel) agar dasbor masuk ke status siap secara konsisten.
  const loadDashboard = useCallback(
    async (activeUser: ApiUser) => {
      setUser(activeUser);
      setStatus("loading-data");
      setConnectionError("");
      try {
        const [
          categoryResult,
          transactionResult,
          summaryResult,
          budgetResult,
          savingsResult,
        ] = await Promise.all([
          api.categories(),
          api.transactions(),
          api.dashboard(month),
          api.budgets(month),
          api.savingsGoals(),
        ]);
        setCategories(categoryResult.data);
        setTransactions(transactionResult.data);
        setTransactionMeta(transactionResult.meta);
        setSummary(summaryResult.data);
        setBudgets(budgetResult.data);
        setSavingsGoals(savingsResult.data);
        setStatus("ready");
      } catch (error) {
        setConnectionError(
          error instanceof ApiError
            ? error.message
            : "Data belum berhasil dimuat.",
        );
        setStatus("error");
      }
    },
    [month],
  );

  // Simpan atau ubah anggaran, muat ulang daftar anggaran, lalu tampilkan notifikasi.
  async function saveBudget(input: {
    categoryId: string;
    month: string;
    amount: number;
  }) {
    await api.saveBudget(input);
    setBudgets((await api.budgets(month)).data);
    const category = categories.find((item) => item.id === input.categoryId);
    showActionNotice(
      "ANGGARAN TERSIMPAN",
      formatAmount(input.amount),
      category ? category.name : "Batas pengeluaran bulanan",
    );
  }

  // Hapus anggaran, muat ulang daftar, lalu tampilkan notifikasi.
  async function deleteBudget(id: string) {
    const budget = budgets.find((item) => item.id === id);
    await api.deleteBudget(id);
    setBudgets((await api.budgets(month)).data);
    showActionNotice(
      "ANGGARAN DIHAPUS",
      budget?.category.name ?? "Batas pengeluaran bulanan",
    );
  }

  // Buat target tabungan baru, atau perbarui bila id tersedia; state diubah lokal tanpa memuat ulang semua data.
  async function saveSavingsGoal(input: {
    id?: string;
    name: string;
    targetAmount: number;
  }) {
    const { data: goal } = input.id
      ? await api.updateSavingsGoal(input.id, {
          name: input.name,
          targetAmount: input.targetAmount,
        })
      : await api.createSavingsGoal({
          name: input.name,
          targetAmount: input.targetAmount,
        });
    setSavingsGoals((current) =>
      input.id
        ? current.map((item) => (item.id === goal.id ? goal : item))
        : [goal, ...current],
    );
    showActionNotice(
      input.id ? "TARGET TABUNGAN DIPERBARUI" : "TARGET TABUNGAN DIBUAT",
      input.name,
      `Target ${formatAmount(input.targetAmount)}`,
    );
  }

  // Hapus target tabungan beserta riwayat setorannya.
  async function deleteSavingsGoal(id: string) {
    await api.deleteSavingsGoal(id);
    setSavingsGoals((current) => current.filter((goal) => goal.id !== id));
    showActionNotice(
      "TARGET TABUNGAN DIHAPUS",
      "Target dan riwayat setorannya telah dihapus.",
    );
  }

  // Catat setoran baru; API mengembalikan target yang sudah diperbarui (progres dihitung server).
  async function addSavingsContribution(
    goalId: string,
    input: { amount: number; date: string; note: string },
  ) {
    const { data: updatedGoal } = await api.addSavingsContribution(
      goalId,
      input,
    );
    setSavingsGoals((current) =>
      current.map((goal) => (goal.id === updatedGoal.id ? updatedGoal : goal)),
    );
    showActionNotice(
      "SETORAN TABUNGAN TERCATAT",
      formatAmount(input.amount),
      updatedGoal.name,
    );
  }

  // Hapus satu setoran dan perbarui target terkait.
  async function deleteSavingsContribution(
    goalId: string,
    contributionId: string,
  ) {
    const { data: updatedGoal } = await api.deleteSavingsContribution(
      goalId,
      contributionId,
    );
    setSavingsGoals((current) =>
      current.map((goal) => (goal.id === updatedGoal.id ? updatedGoal : goal)),
    );
    showActionNotice("SETORAN DIHAPUS", updatedGoal.name);
  }

  // Tambah kategori baru (tanpa duplikat) dan jaga daftar tetap terurut berdasarkan jenis lalu nama.
  async function createCategory(input: {
    name: string;
    type: ApiCategory["type"];
  }) {
    const { data: createdCategory } = await api.createCategory(input);
    setCategories((current) =>
      current.some((category) => category.id === createdCategory.id)
        ? current
        : [...current, createdCategory].sort(
            (first, second) =>
              first.type.localeCompare(second.type) ||
              first.name.localeCompare(second.name, "id"),
          ),
    );
  }

  // Ubah nama kategori lalu muat ulang daftar kategori.
  async function renameCategory(id: string, name: string) {
    await api.updateCategory(id, { name });
    setCategories((await api.categories()).data);
  }

  // Hapus kategori lalu muat ulang daftar kategori.
  async function deleteCategory(id: string) {
    await api.deleteCategory(id);
    setCategories((await api.categories()).data);
  }

  // Cek sesi login begitu bulan siap: 401 berarti belum masuk, error lain berarti server tidak terjangkau.
  // Flag `active` mencegah update state bila efek sudah dibersihkan.
  useEffect(() => {
    if (!month) return;
    let active = true;
    api
      .me()
      .then(({ data }) => {
        if (active) void loadDashboard(data.user);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          setStatus("signed-out");
        } else {
          setConnectionError(
            error instanceof ApiError
              ? error.message
              : "Server belum bisa dijangkau.",
          );
          setStatus("unavailable");
        }
      });
    return () => {
      active = false;
    };
  }, [loadDashboard, month]);

  // Sorot menu navigasi sesuai bagian halaman yang sedang terlihat saat di-scroll (dibatasi satu update per frame).
  useEffect(() => {
    if (status !== "ready") return;
    const sections = [
      "ringkasan",
      "anggaran",
      "transaksi",
      "tabungan",
      "kategori",
    ]
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);
    if (!sections.length) return;
    let frame = 0;
    function updateActiveSection() {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const threshold = 120;
        let active = sections[0].id;
        for (const section of sections) {
          if (section.getBoundingClientRect().top <= threshold)
            active = section.id;
        }
        setActiveNav((current) => (current === active ? current : active));
      });
    }
    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);
    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [status]);

  // Pindah ke bagian halaman dengan scroll halus dan tandai menu yang aktif.
  function navigate(id: string) {
    setActiveNav(id);
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Simpan transaksi baru, lalu sinkronkan daftar, ringkasan, dan anggaran di layar tanpa memuat ulang semuanya.
  async function createTransaction(input: {
    categoryId: string;
    type: ApiTransaction["type"];
    amount: number;
    date: string;
    note: string;
  }) {
    const result = await api.createTransaction(input);
    let budgetWarningText = "";
    // Masukkan ke daftar hanya jika transaksi baru cocok dengan filter yang sedang aktif.
    const matchesFilters =
      (!transactionFilters.type ||
        transactionFilters.type === result.data.type) &&
      (!transactionFilters.categoryId ||
        transactionFilters.categoryId === result.data.category.id) &&
      (!transactionFilters.from ||
        result.data.date.slice(0, 10) >= transactionFilters.from) &&
      (!transactionFilters.to ||
        result.data.date.slice(0, 10) <= transactionFilters.to);
    if (matchesFilters) {
      // Taruh di urutan teratas, batasi 100 item, dan perbarui jumlah total serta jumlah halaman.
      setTransactions((current) => [result.data, ...current].slice(0, 100));
      setTransactionMeta((current) => {
        const total = current.total + 1;
        return {
          ...current,
          page: 1,
          total,
          totalPages: Math.ceil(total / current.limit),
        };
      });
    }
    // Ringkasan dan anggaran hanya diubah bila transaksi jatuh pada bulan yang sedang ditampilkan.
    if (summary && input.date.slice(0, 7) === month) {
      if (input.type === "EXPENSE") {
        // Pengeluaran bisa mengubah status anggaran, jadi ambil ulang untuk memunculkan peringatan bila perlu.
        const refreshed = (await api.budgets(month)).data;
        const affected = refreshed.find(
          (budget) =>
            budget.category.id === input.categoryId && budget.status !== "SAFE",
        );
        setBudgets(refreshed);
        if (affected) {
          budgetWarningText = `${affected.category.name}: budget ${affected.status === "OVER" ? "terlampaui" : "mendekati batas"} (${affected.usagePercent}%).`;
        }
      }
      // Perbarui total, saldo, tren bulan ini, dan rincian per kategori secara lokal.
      setSummary((current) => {
        if (!current) return current;
        const key = current.month;
        const trend = current.trend.map((item) =>
          item.month === key
            ? {
                ...item,
                [input.type === "INCOME" ? "income" : "expense"]:
                  item[input.type === "INCOME" ? "income" : "expense"] +
                  input.amount,
              }
            : item,
        );
        const categorySpending =
          input.type === "EXPENSE"
            ? (() => {
                const category = categories.find(
                  (item) => item.id === input.categoryId,
                );
                if (!category) return current.categorySpending;
                const existing = current.categorySpending.find(
                  (item) => item.categoryId === category.id,
                );
                return existing
                  ? current.categorySpending.map((item) =>
                      item.categoryId === category.id
                        ? { ...item, amount: item.amount + input.amount }
                        : item,
                    )
                  : [
                      ...current.categorySpending,
                      {
                        categoryId: category.id,
                        name: category.name,
                        amount: input.amount,
                      },
                    ];
              })()
            : current.categorySpending;
        return {
          ...current,
          income: current.income + (input.type === "INCOME" ? input.amount : 0),
          expense:
            current.expense + (input.type === "EXPENSE" ? input.amount : 0),
          balance:
            current.balance +
            (input.type === "INCOME" ? input.amount : -input.amount),
          trend,
          categorySpending,
        };
      });
    }
    // Tutup form lalu tampilkan notifikasi transaksi tercatat (beserta peringatan anggaran bila ada).
    setShowForm(false);
    showNotice({
      id: Date.now(),
      type: input.type,
      amount: input.amount,
      category: result.data.category.name,
      note: input.note,
      warning: budgetWarningText,
    });
  }

  // Dipanggil dialog transaksi: mode ubah memanggil update lalu memuat ulang data, mode baru memanggil createTransaction.
  async function saveTransaction(input: {
    categoryId: string;
    type: ApiTransaction["type"];
    amount: number;
    date: string;
    note: string;
  }) {
    if (editingTransaction) {
      await api.updateTransaction(editingTransaction.id, input);
      const [transactionResult, summaryResult, budgetResult] =
        await Promise.all([
          api.transactions(1, transactionFilters),
          api.dashboard(month),
          api.budgets(month),
        ]);
      setTransactions(transactionResult.data);
      setTransactionMeta(transactionResult.meta);
      setSummary(summaryResult.data);
      setBudgets(budgetResult.data);
      setEditingTransaction(null);
      showActionNotice(
        "TRANSAKSI DIPERBARUI",
        input.note || "Transaksi",
        formatAmount(input.amount),
      );
      return;
    }
    await createTransaction(input);
  }

  // Hapus transaksi lalu muat ulang daftar, ringkasan, dan anggaran agar angka tetap akurat.
  async function removeTransaction(transaction: ApiTransaction) {
    await api.deleteTransaction(transaction.id);
    const [transactionResult, summaryResult, budgetResult] = await Promise.all([
      api.transactions(1, transactionFilters),
      api.dashboard(month),
      api.budgets(month),
    ]);
    setTransactions(transactionResult.data);
    setTransactionMeta(transactionResult.meta);
    setSummary(summaryResult.data);
    setBudgets(budgetResult.data);
    showActionNotice(
      "TRANSAKSI DIHAPUS",
      transaction.note || transaction.category.name,
      formatAmount(transaction.amount),
    );
  }

  // Keluar: panggil API, lalu kosongkan semua data di memori walaupun API gagal dihubungi.
  async function logout() {
    try {
      await api.logout();
    } catch {
      /* Local sign-out still clears account data when the API is unavailable. */
    } finally {
      setUser(null);
      setCategories([]);
      setTransactions([]);
      setTransactionMeta({ page: 1, limit: 100, total: 0, totalPages: 0 });
      setTransactionFilters({});
      setSummary(null);
      setSavingsGoals([]);
      if (noticeTimer.current !== null)
        window.clearTimeout(noticeTimer.current);
      noticeTimer.current = null;
      setNotice(null);
      setStatus("signed-out");
    }
  }

  // Layar pemuatan (kerangka) saat cek sesi atau memuat data.
  if (status === "loading" || status === "loading-data") {
    return (
      <main className="loading-page">
        <div className="loading-brand">
          sisa<span>.</span>in
        </div>
        <div className="loading-skeleton" aria-label="Memuat data akun" />
      </main>
    );
  }

  // Belum masuk atau server tidak terjangkau: tampilkan layar masuk/daftar.
  if (status === "signed-out" || status === "unavailable") {
    return (
      <AuthScreen
        connectionError={status === "unavailable" ? connectionError : undefined}
        onAuthenticated={loadDashboard}
      />
    );
  }

  // Data gagal dimuat: beri pilihan coba lagi atau keluar.
  if (status === "error" || !user || !summary) {
    return (
      <main className="connection-page">
        <section className="connection-card">
          <p className="eyebrow">Koneksi data</p>
          <h1>Data belum termuat</h1>
          <p>{connectionError || "Coba muat ulang dashboard."}</p>
          <div>
            <button
              className="primary-button"
              onClick={() => user && void loadDashboard(user)}
            >
              Coba lagi
            </button>
            <button className="secondary-button" onClick={() => void logout()}>
              Keluar
            </button>
          </div>
        </section>
      </main>
    );
  }

  // Tampilan dasbor utama setelah semua data siap.
  return (
    <main className="app-shell">
      {/* Bilah atas: logo dan menu profil (suara notifikasi + keluar) */}
      <header className="topbar">
        <a
          className="brand"
          href="#ringkasan"
          onClick={() => navigate("ringkasan")}
          aria-label="Sisa.in, ke ringkasan"
        >
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>
            sisa<span className="brand-dot">.</span>in
          </span>
        </a>
        <div className="topbar-right">
          <div className="profile-control" ref={profileRef}>
            <button
              className="profile-trigger"
              type="button"
              aria-expanded={profileOpen}
              aria-controls="profile-menu"
              onClick={() => setProfileOpen((open) => !open)}
            >
              <span className="avatar" aria-hidden="true">
                {getInitials(user.name)}
              </span>
              <span className="profile-trigger-name">{user.name}</span>
              <span className="profile-caret" aria-hidden="true">
                ⌄
              </span>
            </button>
            {profileOpen && (
              <section
                className="profile-menu"
                id="profile-menu"
                aria-label="Profil akun"
              >
                <span className="profile-menu-label">Akun</span>
                <strong>{user.name}</strong>
                <span className="profile-email">{user.email}</span>
                <button
                  className="sound-preference"
                  type="button"
                  aria-pressed={soundEnabled}
                  onClick={toggleNotificationSound}
                >
                  Suara notifikasi{" "}
                  <span>{soundEnabled ? "Aktif" : "Nonaktif"}</span>
                </button>
                <button
                  className="logout-button"
                  type="button"
                  onClick={() => void logout()}
                >
                  Keluar
                </button>
              </section>
            )}
          </div>
        </div>
      </header>

      {/* Isi halaman */}
      <div className="content-wrap">
        <section className="page-heading" id="ringkasan">
          <div>
            <p className="eyebrow">{dateLabel}</p>
            <h1>Ringkasan keuangan</h1>
            <p className="heading-subtitle">
              Pantau uangmu, atur langkah berikutnya.
            </p>
          </div>
          <Image
            className="heading-illustration"
            src="/illustrations/monthly-plan.svg"
            width={130}
            height={90}
            alt=""
            priority
          />
          <button
            className="primary-button desktop-add"
            type="button"
            onClick={() => setShowForm(true)}
          >
            <span aria-hidden="true">＋</span>
          </button>
        </section>

        {/* Kartu saldo, total pemasukan, dan total pengeluaran bulan ini */}
        <SummarySection
          income={summary.income}
          expense={summary.expense}
          month={month}
        />

        {/* Perencana anggaran dan grafik arus kas */}
        <div className="dashboard-grid">
          <BudgetPlanner
            month={month}
            budgets={budgets}
            categories={categories}
            onSave={saveBudget}
            onDelete={deleteBudget}
          />
          <CashflowPanel trend={summary.trend} />
        </div>
        {budgetAlert && (
          <p className="budget-warning" role="status">
            {budgetAlert.category.name}: budget{" "}
            {budgetAlert.status === "OVER" ? "terlampaui" : "mendekati batas"} (
            {budgetAlert.usagePercent}%).
          </p>
        )}

        {/* Riwayat transaksi: filter, muat lebih banyak, ubah, dan hapus */}
        <TransactionsPanel
          transactions={transactions}
          categories={categories}
          filters={transactionFilters}
          total={transactionMeta.total}
          page={transactionMeta.page}
          totalPages={transactionMeta.totalPages}
          onFilterChange={async (filters) => {
            const result = await api.transactions(1, filters);
            setTransactions(result.data);
            setTransactionMeta(result.meta);
            setTransactionFilters(filters);
          }}
          onLoadMore={async () => {
            const nextPage = transactionMeta.page + 1;
            const result = await api.transactions(nextPage, transactionFilters);
            setTransactions((current) => [...current, ...result.data]);
            setTransactionMeta(result.meta);
          }}
          onEdit={(transaction) => setEditingTransaction(transaction)}
          onDelete={removeTransaction}
        />
        {/* Target dan setoran tabungan */}
        <SavingsSection
          goals={savingsGoals}
          onSaveGoal={saveSavingsGoal}
          onDeleteGoal={deleteSavingsGoal}
          onAddContribution={addSavingsContribution}
          onDeleteContribution={deleteSavingsContribution}
        />
        {/* Pengelolaan kategori */}
        <CategorySection
          categories={categories}
          onCreate={createCategory}
          onRename={renameCategory}
          onDelete={deleteCategory}
        />

        <footer className="page-footer">
          <span>Transaksi dan kategori tersimpan di akunmu.</span>
          <span>Sisa.in</span>
        </footer>
      </div>

      <button
        className="mobile-add"
        type="button"
        onClick={() => setShowForm(true)}
        aria-label="Tambah transaksi"
      >
        <span aria-hidden="true">＋</span>
      </button>
      <FloatingNav activeNav={activeNav} onNavigate={navigate} />

      <button
        className="primary-button desktop-add"
        type="button"
        onClick={() => setShowForm(true)}
      >
        <span aria-hidden="true">＋</span> Tambah transaksi
      </button>

      {/* Navigasi melayang, notifikasi, dan dialog tambah/ubah transaksi */}
      <FloatingNav activeNav={activeNav} onNavigate={navigate} />
      {notice && (
        <TransactionAlert
          transaction={notice}
          onDismiss={() => setNotice(null)}
        />
      )}
      {(showForm || editingTransaction) && (
        <TransactionDialog
          key={editingTransaction?.id ?? "new"}
          open
          categories={categories}
          initialTransaction={editingTransaction}
          onClose={() => {
            setShowForm(false);
            setEditingTransaction(null);
          }}
          onCreate={saveTransaction}
        />
      )}
    </main>
  );
}
