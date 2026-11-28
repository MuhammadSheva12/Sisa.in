# Sisa.in

**Atur uang, lebih tenang.**

[Demo online](https://sisa-in-tau.vercel.app/) · [Dokumentasi API](docs/api.md)

Sisa.in adalah aplikasi pencatatan keuangan pribadi untuk membantu pengguna memahami arus kas, mengatur batas pengeluaran per kategori, dan membangun kebiasaan menabung.

> Antarmuka dan panduan menggunakan Bahasa Indonesia. Aplikasi lokal berjalan di `http://localhost:3000`.

## Fitur

- Autentikasi daftar, masuk, keluar dengan JWT pada cookie `httpOnly`.
- Kategori pemasukan dan pengeluaran dengan kategori bawaan.
- Pencatatan transaksi, filter, pagination, dan format nominal Rupiah.
- Budget Planner bulanan dengan jumlah terpakai, sisa, persentase, dan status aman, mendekati batas, atau melewati batas.
- Target tabungan dan setoran yang dicatat terpisah dari transaksi.
- Ringkasan dashboard, grafik arus kas, transaksi terbaru, serta notifikasi saat data dicatat.
- Navigasi responsif untuk layar ponsel dan desktop.

## Demo

- **Demo online:** [https://sisa-in-tau.vercel.app/](https://sisa-in-tau.vercel.app/)
- **Akun demo:** daftar akun baru langsung di halaman demo. Tidak perlu email asli.
- **Demo lokal:** `http://localhost:3000` setelah aplikasi dijalankan.

## Tangkapan layar

| Dashboard | Budget Planner |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Budget Planner](docs/screenshots/budget.png) |

| Transaksi | Tampilan mobile |
|---|---|
| ![Transaksi](docs/screenshots/transactions.png) | ![Mobile](docs/screenshots/mobile.png) |

## Tech Stack

| Kategori | Teknologi |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js, TypeScript |
| Validasi API | Zod |
| ORM | Prisma |
| Database | PostgreSQL |
| Autentikasi | JWT, HttpOnly Cookies |
| Keamanan password | bcrypt |
| Keamanan API | Helmet, CORS, Rate Limiting |
| Lingkungan pengembangan | Docker Compose |

### Infrastruktur & Deployment

| Layanan | Kegunaan |
|---|---|
| Vercel | Deployment frontend |
| Railway | Deployment API backend |
| Neon | PostgreSQL terkelola |
| Docker Compose | Lingkungan pengembangan lokal |

## Arsitektur Sistem

Sisa.in menggunakan arsitektur frontend dan backend yang terpisah. Frontend berkomunikasi dengan backend melalui API untuk memproses data dan menjalankan fungsi aplikasi.

```text
                Pengguna / Browser
                       |
                       v
               Next.js Frontend
               (Deployment Vercel)
                       |
                API Proxy (/api/v1)
                       |
                       v
               Express REST API
               (Deployment Railway)
                       |
              Routes / Controllers
                       |
              Services / Validasi
                       |
                       v
                  Prisma ORM
                       |
                       v
                 PostgreSQL
                (Database Neon)
```

Backend API disusun menggunakan routes, controllers, services, dan lapisan validasi. Middleware autentikasi digunakan untuk melindungi endpoint tertentu, sedangkan pengambilan dan pengelolaan data dibatasi berdasarkan pengguna yang sedang masuk.

### ERD

```mermaid
erDiagram
  USERS ||--o{ CATEGORIES : owns
  USERS ||--o{ TRANSACTIONS : records
  USERS ||--o{ BUDGETS : sets
  USERS ||--o{ SAVINGS_GOALS : owns
  SAVINGS_GOALS ||--o{ SAVINGS_CONTRIBUTIONS : receives
  CATEGORIES ||--o{ TRANSACTIONS : classifies
  CATEGORIES ||--o{ BUDGETS : limits
```

Pada skema Prisma, setiap pengguna memiliki kategori, transaksi, anggaran, dan target tabungan. Setoran tabungan terhubung ke target tabungan, bukan langsung ke pengguna.

Dokumentasi lengkap: [PRD](docs/PRD.md), [ERD](docs/erd.md), dan [daftar endpoint API](docs/api.md).

## Menjalankan secara lokal

Pastikan Node.js, npm, dan Docker Desktop tersedia. Buat berkas environment dari contoh; jika `.env` sudah berisi konfigurasi sendiri, jangan menimpanya.

### Windows (PowerShell)

```powershell
Copy-Item .env.example .env
Copy-Item backend\.env.example backend\.env
docker compose up -d db
Set-Location backend
npm.cmd ci
npm.cmd run db:generate
npm.cmd run db:migrate:deploy
npm.cmd run db:seed
Set-Location ..
npm.cmd ci
npm.cmd run dev
```

### macOS / Linux

```bash
cp .env.example .env
cp backend/.env.example backend/.env
docker compose up -d db
cd backend
npm ci
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
cd ..
npm ci
npm run dev
```

Buka `http://localhost:3000`. Skrip pengembangan menjalankan frontend pada port 3000 dan API pada port 4000. PostgreSQL pada Compose dipetakan ke `localhost:5433`. Periksa `backend/.env` agar `DATABASE_URL` sesuai dengan konfigurasi database lokal.

### Menjalankan semua layanan dengan Docker

```powershell
Copy-Item .env.example .env
docker compose up --build -d
docker compose exec api npm run db:seed
```

Kemudian buka `http://localhost:3000`. Untuk menghentikan layanan tanpa menghapus volume database:

```powershell
docker compose down
```

## Perintah pengembangan

Jalankan dari root repository:

```powershell
npm.cmd run dev       # frontend :3000 dan backend :4000
npm.cmd run lint      # pemeriksaan ESLint frontend
npm.cmd run build     # build frontend
```

Jalankan perintah backend dari folder `backend/`:

```powershell
npm.cmd run build
npm.cmd test
npm.cmd run db:studio
```

> Pengguna macOS/Linux cukup mengganti `npm.cmd` dengan `npm`.

## Environment

Salin nilai contoh pada `.env.example` dan `backend/.env.example`, lalu sesuaikan untuk lingkungan Anda. Variabel inti:

| Variabel | Kegunaan |
| --- | --- |
| `DATABASE_URL` | URL koneksi PostgreSQL untuk backend |
| `JWT_SECRET` | Secret acak untuk menandatangani sesi JWT |
| `CLIENT_ORIGIN` | Origin frontend yang diizinkan oleh CORS |
| `PORT` | Port API; default lokal `4000` |
| `NEXT_PUBLIC_API_URL` | Prefix API yang dipakai frontend; default `/api/v1` |

Jangan commit file `.env` atau secret produksi ke repository.

## Deployment

Sisa.in di-deploy dengan arsitektur terpisah:

| Layanan | Platform |
|---|---|
| Frontend (Next.js) | Vercel |
| Backend (Express REST API) | Railway |
| Database (PostgreSQL) | Neon |

Frontend meneruskan request `/api/v1` ke backend melalui API proxy. Environment variable produksi (`DATABASE_URL`, `JWT_SECRET`, `CLIENT_ORIGIN`, `NEXT_PUBLIC_API_URL`) diatur lewat dashboard masing-masing platform, dan migrasi Prisma dijalankan pada database produksi sebelum rilis (`npm run db:migrate:deploy`). Kredensial seed demo tidak digunakan pada deployment publik.

Demo online: [https://sisa-in-tau.vercel.app/](https://sisa-in-tau.vercel.app/)

## Struktur repository

```text
.
├── app/                 # halaman dan layout Next.js
├── components/          # komponen antarmuka
├── lib/                 # utilitas dan akses API frontend
├── backend/
│   ├── prisma/          # skema, migrasi, dan seed
│   ├── src/             # routes, controllers, services, middleware
│   └── test/            # pengujian backend
├── docs/                # dokumentasi API, ERD, dan PRD
├── public/              # ilustrasi dan aset suara
├── .github/workflows/   # workflow CI
└── compose.yaml         # PostgreSQL, API, dan frontend
```

## Tentang proyek ini

Sisa.in saya bangun sebagai proyek full-stack untuk mempraktikkan alur lengkap aplikasi web: validasi input dengan Zod, REST API berlapis (routes, controllers, services), autentikasi JWT dengan cookie `httpOnly`, database relasional dengan Prisma dan PostgreSQL, serta logika perhitungan budget bulanan.

Masukan dan saran sangat diterima lewat Issues atau pull request.

## Lisensi

Dirilis di bawah [MIT License](LICENSE).
