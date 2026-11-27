# API Sisa.in v1

Base URL lokal: `http://localhost:4000/api/v1`. Endpoint terproteksi memakai JWT di cookie `sisa_token` (httpOnly). Kirim request browser dengan credentials.

## Auth

| Method | Path | Request body | Response sukses |
| --- | --- | --- | --- |
| POST | `/auth/register` | `{ "name", "email", "password" }` | `201 { data: { user } }` dan cookie sesi |
| POST | `/auth/login` | `{ "email", "password" }` | `200 { data: { user } }` dan cookie sesi |
| POST | `/auth/logout` | — | `200 { data: { message } }`; cookie dihapus |
| GET | `/auth/me` | — | `200 { data: { user } }` |

Daftar dan login dibatasi rate limiter. Daftar membuat kategori bawaan untuk akun.

## Kategori

Semua endpoint kategori memerlukan autentikasi.

| Method | Path | Request body | Response sukses |
| --- | --- | --- | --- |
| GET | `/categories` | — | `200 { data: Category[] }` |
| POST | `/categories` | `{ "name", "type": "INCOME" | "EXPENSE", "color?", "icon?" }` | `201 { data: Category }` |
| PATCH | `/categories/:id` | Satu atau lebih field kategori | `200 { data: Category }` |
| DELETE | `/categories/:id` | — | `204` |

Kategori bawaan tidak dapat dihapus. Kategori yang sudah dipakai transaksi juga tidak dapat dihapus atau diubah jenisnya.

## Transaksi

Semua endpoint transaksi memerlukan autentikasi. `amount` adalah integer rupiah positif. `date` memakai format `YYYY-MM-DD`.

| Method | Path | Request body / query | Response sukses |
| --- | --- | --- | --- |
| GET | `/transactions` | Query opsional `type`, `categoryId`, `from`, `to`, `page`, `limit` | `200 { data: Transaction[], meta: { page, limit, total, totalPages } }` |
| POST | `/transactions` | `{ "categoryId", "type", "amount", "date", "note?" }` | `201 { data: Transaction }` |
| GET | `/transactions/:id` | — | `200 { data: Transaction }` |
| PATCH | `/transactions/:id` | Satu atau lebih field transaksi | `200 { data: Transaction }` |
| DELETE | `/transactions/:id` | — | `204` |

Transaksi hanya dapat memakai kategori milik akun yang sama dan jenis kategori harus cocok dengan jenis transaksi.

## Budget Planner

Semua endpoint budget memerlukan autentikasi. Bulan menggunakan `YYYY-MM` dan disimpan sebagai tanggal pertama pada bulan tersebut.

| Method | Path | Request body / query | Response sukses |
| --- | --- | --- | --- |
| GET | `/budgets?month=YYYY-MM` | Query bulan opsional (default bulan berjalan) | `200 { data: Budget[] }` dengan `spent`, `remaining`, `usagePercent`, dan `status` |
| PUT | `/budgets` | `{ "categoryId", "month", "amount" }` | `200 { data: Budget }`; membuat atau memperbarui satu budget unik |
| DELETE | `/budgets/:id` | â€” | `204` |

Status budget: `SAFE` (<80%), `NEAR` (80â€“99%), dan `OVER` (>=100%). Hanya kategori pengeluaran milik akun yang dapat diberi budget.

## Tabungan

Semua endpoint tabungan memerlukan autentikasi. `targetAmount` dan `amount` adalah integer rupiah positif. Setoran tabungan disimpan terpisah dan tidak memengaruhi saldo transaksi.

| Method | Path | Request body | Response sukses |
| --- | --- | --- | --- |
| GET | `/savings-goals` | — | `200 { data: SavingsGoal[] }` termasuk setoran, `savedAmount`, `remainingAmount`, `progressPercent`, dan `isComplete` |
| POST | `/savings-goals` | `{ "name", "targetAmount" }` | `201 { data: SavingsGoal }` |
| PATCH | `/savings-goals/:goalId` | `{ "name?", "targetAmount?" }` | `200 { data: SavingsGoal }` |
| DELETE | `/savings-goals/:goalId` | — | `204`, target dan riwayat setorannya dihapus |
| POST | `/savings-goals/:goalId/contributions` | `{ "amount", "date": "YYYY-MM-DD", "note?" }` | `201 { data: SavingsGoal }` dengan progres terbaru |
| DELETE | `/savings-goals/:goalId/contributions/:contributionId` | — | `200 { data: SavingsGoal }` dengan progres terbaru |

## Dashboard

| Method | Path | Request query | Response sukses |
| --- | --- | --- | --- |
| GET | `/dashboard/summary` | `month=YYYY-MM` (opsional, default bulan berjalan) | `200 { data: { month, income, expense, balance, trend, categorySpending } }` |

## Error

Semua error menggunakan bentuk `{ "error": { "code", "message", "details?" } }`. Status yang digunakan: `400` input tidak valid, `401` sesi tidak ada/kedaluwarsa, `404` data/endpoint tidak ditemukan, `409` konflik data, dan `500` kesalahan server.
