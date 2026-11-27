// Tipe data respons API backend; dipakai bersama oleh semua komponen agar bentuk datanya seragam.
// Data pengguna yang sedang login.
export type ApiUser = { id: string; name: string; email: string };
// Kategori pemasukan/pengeluaran milik pengguna (isDefault = kategori bawaan yang tidak bisa dihapus).
export type ApiCategory = {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
  color: string | null;
  icon: string | null;
  isDefault: boolean;
};
// Satu transaksi beserta kategorinya; amount dalam Rupiah bulat, date berformat ISO.
export type ApiTransaction = {
  id: string;
  type: "INCOME" | "EXPENSE";
  amount: number;
  date: string;
  createdAt: string;
  note: string | null;
  category: { id: string; name: string; type: "INCOME" | "EXPENSE" };
};

// Filter riwayat transaksi: jenis, kategori, dan rentang tanggal (semuanya opsional).
export type ApiTransactionFilters = {
  type?: ApiTransaction["type"];
  categoryId?: string;
  from?: string;
  to?: string;
};
// Ringkasan dasbor: total bulan ini, tren 6 bulan, dan pengeluaran per kategori.
export type ApiDashboardSummary = {
  month: string;
  income: number;
  expense: number;
  balance: number;
  trend: { month: string; income: number; expense: number }[];
  categorySpending: { categoryId: string; name: string; amount: number }[];
};
// Anggaran satu kategori dalam satu bulan, lengkap dengan pemakaian dan statusnya (SAFE/NEAR/OVER).
export type ApiBudget = {
  id: string;
  category: { id: string; name: string; type: "EXPENSE" };
  month: string;
  amount: number;
  spent: number;
  remaining: number;
  usagePercent: number;
  status: "SAFE" | "NEAR" | "OVER";
};
// Satu setoran tabungan.
export type ApiSavingsContribution = { id: string; amount: number; date: string; note: string | null; createdAt: string; updatedAt: string };
// Target tabungan beserta progres dan riwayat setorannya.
export type ApiSavingsGoal = {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  remainingAmount: number;
  progressPercent: number;
  isComplete: boolean;
  createdAt: string;
  updatedAt: string;
  contributions: ApiSavingsContribution[];
};

// Error khusus API: membawa pesan ramah pengguna, status HTTP, dan kode error dari backend.
export class ApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly code: string) {
    super(message);
  }
}

// Alamat dasar API dari env (default proyek: /api/v1, yang diteruskan Next.js ke server Express).
const apiBase = process.env.NEXT_PUBLIC_API_URL;

// Pembungkus fetch untuk semua panggilan API: mengirim cookie sesi, mengubah kegagalan menjadi ApiError
// berpesan Indonesia, dan menangani respons tanpa isi (204).
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!apiBase) throw new ApiError("Alamat API belum diatur. Isi NEXT_PUBLIC_API_URL di file .env.local.", 0, "API_NOT_CONFIGURED");

  // Gagal terhubung (server/database mati) dibedakan dari error yang dibalas server.
  let response: Response;
  try {
    response = await fetch(`${apiBase}${path}`, {
      ...init,
      credentials: "include",
      headers: { ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
    });
  } catch {
    throw new ApiError("Server belum bisa dijangkau. Pastikan backend dan database sedang berjalan.", 0, "API_UNAVAILABLE");
  }

  // Ambil pesan error dari backend bila ada; jika tidak, pakai pesan umum.
  if (!response.ok) {
    const result = await response.json().catch(() => null) as { error?: { code?: string; message?: string } } | null;
    throw new ApiError(result?.error?.message ?? "Permintaan tidak berhasil. Coba lagi.", response.status, result?.error?.code ?? "REQUEST_FAILED");
  }

  // 204 = berhasil tanpa isi (mis. setelah menghapus data).
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

// Kumpulan fungsi pemanggil endpoint backend, dikelompokkan per fitur.
export const api = {
  // Autentikasi: cek sesi, masuk, daftar, keluar.
  me: () => request<{ data: { user: ApiUser } }>("/auth/me"),
  login: (input: { email: string; password: string }) => request<{ data: { user: ApiUser } }>("/auth/login", { method: "POST", body: JSON.stringify(input) }),
  register: (input: { name: string; email: string; password: string }) => request<{ data: { user: ApiUser } }>("/auth/register", { method: "POST", body: JSON.stringify(input) }),
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  // Kategori: daftar, tambah, ubah nama, hapus.
  categories: () => request<{ data: ApiCategory[] }>("/categories"),
  createCategory: (input: { name: string; type: ApiCategory["type"] }) => request<{ data: ApiCategory }>("/categories", { method: "POST", body: JSON.stringify(input) }),
  updateCategory: (id: string, input: { name: string }) => request<{ data: ApiCategory }>(`/categories/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
  deleteCategory: (id: string) => request<void>(`/categories/${id}`, { method: "DELETE" }),
  // Transaksi: filter dan paginasi dilakukan di server agar setiap halaman riwayat memakai aturan yang sama.
  transactions: (page = 1, filters: ApiTransactionFilters = {}) => {
    const query = new URLSearchParams({ page: String(page), limit: "100" });
    if (filters.type) query.set("type", filters.type);
    if (filters.categoryId) query.set("categoryId", filters.categoryId);
    if (filters.from) query.set("from", filters.from);
    if (filters.to) query.set("to", filters.to);
    return request<{ data: ApiTransaction[]; meta: { page: number; limit: number; total: number; totalPages: number } }>(`/transactions?${query.toString()}`);
  },
  // Ringkasan dasbor untuk bulan tertentu (format YYYY-MM).
  dashboard: (month: string) => request<{ data: ApiDashboardSummary }>(`/dashboard/summary?month=${month}`),
  // Tambah, ubah, dan hapus transaksi.
  createTransaction: (input: { categoryId: string; type: "INCOME" | "EXPENSE"; amount: number; date: string; note: string }) => request<{ data: ApiTransaction }>("/transactions", { method: "POST", body: JSON.stringify(input) }),
  updateTransaction: (id: string, input: { categoryId: string; type: "INCOME" | "EXPENSE"; amount: number; date: string; note: string }) => request<{ data: ApiTransaction }>(`/transactions/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
  deleteTransaction: (id: string) => request<void>(`/transactions/${id}`, { method: "DELETE" }),
  // Anggaran bulanan per kategori (saveBudget = buat atau perbarui).
  budgets: (month: string) => request<{ data: ApiBudget[] }>(`/budgets?month=${month}`),
  saveBudget: (input: { categoryId: string; month: string; amount: number }) => request<{ data: unknown }>("/budgets", { method: "PUT", body: JSON.stringify(input) }),
  deleteBudget: (id: string) => request<void>(`/budgets/${id}`, { method: "DELETE" }),
  // Target tabungan dan setorannya.
  savingsGoals: () => request<{ data: ApiSavingsGoal[] }>("/savings-goals"),
  createSavingsGoal: (input: { name: string; targetAmount: number }) => request<{ data: ApiSavingsGoal }>("/savings-goals", { method: "POST", body: JSON.stringify(input) }),
  updateSavingsGoal: (id: string, input: { name: string; targetAmount: number }) => request<{ data: ApiSavingsGoal }>(`/savings-goals/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
  deleteSavingsGoal: (id: string) => request<void>(`/savings-goals/${id}`, { method: "DELETE" }),
  addSavingsContribution: (goalId: string, input: { amount: number; date: string; note?: string }) => request<{ data: ApiSavingsGoal }>(`/savings-goals/${goalId}/contributions`, { method: "POST", body: JSON.stringify(input) }),
  deleteSavingsContribution: (goalId: string, contributionId: string) => request<{ data: ApiSavingsGoal }>(`/savings-goals/${goalId}/contributions/${contributionId}`, { method: "DELETE" }),
};
