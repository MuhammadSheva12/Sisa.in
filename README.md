# Sisa.in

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

- **Demo lokal:** `http://localhost:3000` setelah aplikasi dijalankan.
- **Demo online:** [https://sisa-in-tau.vercel.app/](https://sisa-in-tau.vercel.app/)

## Tangkapan layar

Screenshot aplikasi belum disertakan di repository. Tambahkan tangkapan layar antarmuka desktop dan mobile ke `docs/screenshots/`, lalu tampilkan di bagian ini sebelum membagikan README sebagai portofolio.

## Tech Stack

| Category | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js, TypeScript |
| API Validation | Zod |
| ORM | Prisma |
| Database | PostgreSQL |
| Authentication | JWT, HttpOnly Cookies |
| Password Security | bcrypt |
| Security | Helmet, CORS, Rate Limiting |
| Development Environment | Docker Compose |

### Infrastructure & Deployment

| Service | Purpose |
|---|---|
| Vercel | Frontend deployment |
| Railway | Backend API deployment |
| Neon | Managed PostgreSQL database |
| Docker Compose | Local development environment |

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

Dokumen kebutuhan produk ada di [docs/PRD.md](docs/PRD.md). Detail ERD ada di [docs/erd.md](docs/erd.md), daftar endpoint dan format respons ada di [docs/api.md](docs/api.md), dan bahan tanya jawab wawancara ada di [docs/interview.md](docs/interview.md). Pastikan seluruh berkas tersebut memang tersedia di repository.

## Menjalankan secara lokal (Windows PowerShell)

Pastikan Node.js, npm, dan Docker Desktop tersedia. Buat berkas environment dari contoh; jika `.env` sudah berisi konfigurasi sendiri, jangan menimpanya.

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
z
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

Status deployment dan URL demo publik tidak dapat dipastikan dari empat berkas konfigurasi yang diperiksa. Jika belum tersedia, untuk deployment Anda dapat menyiapkan PostgreSQL terkelola (misalnya Neon atau Supabase), deploy API Express ke Railway atau Render, lalu deploy frontend Next.js ke Vercel. Atur environment variable produksi, origin CORS, URL database, dan secret JWT pada dashboard masing-masing platform. Jalankan migrasi Prisma pada database produksi sebelum menerima trafik; jangan gunakan kredensial seed demo di deployment publik.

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
├── docs/                # dokumentasi API, ERD, dan wawancara
├── public/              # ilustrasi dan aset suara
├── .github/workflows/   # workflow CI
└── compose.yaml         # PostgreSQL, API, dan frontend
```

## Catatan portofolio

Sisa.in menampilkan alur full-stack dari formulir dan validasi hingga API, database relasional, autentikasi, serta perhitungan budget. Sebelum mengirim lamaran, lengkapi bagian screenshot dan tautan demo publik setelah deployment.
