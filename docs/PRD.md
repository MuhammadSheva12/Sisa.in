# Product Requirements Document (PRD)

## 1. Informasi dokumen

| Properti | Nilai |
| --- | --- |
| Produk | Sisa.in |
| Jenis dokumen | PRD untuk MVP |
| Status | Draf kebutuhan berdasarkan brief pemilik proyek |
| Bahasa produk | Bahasa Indonesia |
| Tanggal | 27 November 2026 |

Dokumen ini merangkum tujuan, ruang lingkup, perilaku, dan kriteria penerimaan Sisa.in. Detail endpoint aktif didokumentasikan di [docs/api.md](api.md), sedangkan struktur data dijelaskan di [docs/erd.md](erd.md).

## 2. Ringkasan produk

Sisa.in adalah aplikasi web pencatatan keuangan pribadi. Pengguna mencatat pemasukan dan pengeluaran, menetapkan batas belanja bulanan per kategori, serta membuat target tabungan yang dapat diisi kapan saja. Dashboard membantu pengguna melihat arus kas dan kondisi budget dalam satu tempat.

## 3. Masalah dan peluang

Catatan pemasukan dan pengeluaran sering tersebar atau hanya diperiksa setelah uang terpakai. Pengguna membutuhkan cara sederhana untuk mencatat transaksi, membandingkan belanja dengan batas yang ditetapkan sendiri, dan memantau kemajuan tabungan tanpa mencampur setoran tabungan dengan pengeluaran.

## 4. Tujuan dan bukan tujuan

### Tujuan MVP

- Memungkinkan pengguna mengelola akun pribadi dengan autentikasi.
- Memudahkan pencatatan dan pencarian transaksi pemasukan/pengeluaran.
- Memberi gambaran penggunaan budget bulanan dan peringatan yang mudah dipahami.
- Memisahkan target/setoran tabungan dari arus transaksi agar setoran tidak salah dihitung sebagai belanja.
- Menyediakan dashboard yang dapat digunakan pada ponsel dan desktop.

### Bukan tujuan

- OCR atau pemindaian struk.
- Bot chat, prediksi atau rekomendasi AI.
- Multi-mata uang.
- PWA, ekspor CSV, atau sistem notifikasi lanjutan.
- Integrasi rekening bank, pembayaran, atau sinkronisasi transaksi otomatis.
- Kolaborasi beberapa pengguna dalam satu akun/anggaran.

## 5. Pengguna sasaran dan kebutuhan

### Pengguna utama: individu yang mengatur keuangan pribadi

Pengguna ingin tahu ke mana uangnya pergi, menetapkan batas untuk kategori seperti makan atau transportasi, dan melihat saat belanja mendekati batas.

Kebutuhan utama:

1. Mencatat pemasukan atau pengeluaran dengan cepat.
2. Memilih kategori yang sesuai dan menemukan transaksi lama.
3. Menetapkan budget per kategori untuk suatu bulan.
4. Memahami sisa budget tanpa menghitung manual.
5. Menabung menuju jumlah tujuan melalui setoran bertahap.

### Pengguna sekunder: perekrut atau peninjau portofolio

Peninjau membutuhkan aplikasi yang bisa dicoba dengan akun demo, dokumentasi yang jelas, serta alur utama yang berfungsi tanpa setup rumit.

## 6. Ruang lingkup dan prioritas

Semua kebutuhan di bawah merupakan cakupan MVP. **Wajib** berarti perlu berfungsi untuk alur inti. **Diutamakan** berarti melengkapi pengalaman MVP setelah alur wajib beres.

### 6.1 Akun dan autentikasi — Wajib

- Pengguna dapat mendaftar dengan nama, email, dan kata sandi, masuk, serta keluar.
- Kata sandi disimpan sebagai hash bcrypt; kata sandi asli tidak disimpan.
- Sesi menggunakan JWT dalam cookie `httpOnly`.
- Pengguna yang belum masuk tidak dapat membaca atau mengubah data aplikasi.
- Respons autentikasi dan error tidak membocorkan kata sandi atau token.

### 6.2 Kategori — Wajib

- Pengguna dapat melihat kategori pemasukan dan pengeluaran miliknya.
- Sistem membuat kategori bawaan saat akun dibuat.
- Pengguna dapat menambah, mengganti nama, dan menghapus kategori khusus.
- Kategori pada dropdown transaksi dan budget harus mengikuti data kategori terbaru setelah perubahan berhasil.
- Kategori yang sudah dipakai transaksi atau menjadi referensi budget mengikuti aturan integritas relasi; UI menampilkan alasan jika penghapusan tidak dapat dilakukan.

### 6.3 Transaksi — Wajib

- Pengguna dapat membuat, membaca, mengubah, dan menghapus transaksi.
- Setiap transaksi memiliki jenis (pemasukan/pengeluaran), nominal Rupiah integer positif, kategori, tanggal transaksi, catatan opsional, serta waktu pencatatan.
- Kategori harus dimiliki pengguna yang sedang masuk dan jenis kategorinya harus cocok dengan jenis transaksi.
- Nominal diinput dan ditampilkan dengan pemisah ribuan lokal Indonesia, misalnya `1.000.000`.
- Pengguna dapat memfilter transaksi berdasarkan jenis, kategori, dan rentang tanggal, serta menelusuri hasil dengan pagination.
- Aktivitas menampilkan tanggal transaksi; detail/metadata pencatatan dapat menampilkan waktu transaksi dicatat.
- Daftar riwayat menyediakan scroll saat daftar panjang dan cara memuat halaman lama berikutnya. Tidak boleh diam-diam membatasi tampilan hanya pada sejumlah kecil transaksi terbaru.
- Setelah transaksi berhasil ditambah, diubah, atau dihapus, ringkasan dan budget terkait diperbarui.

### 6.4 Budget Planner — Wajib

- Pengguna dapat menetapkan atau mengubah satu batas pengeluaran per kategori dan bulan.
- Hanya kategori pengeluaran milik pengguna yang dapat diberi budget.
- Sistem menghitung total transaksi pengeluaran pada kategori dan bulan yang sama.
- Nilai yang ditampilkan: batas budget, terpakai, sisa, dan persentase penggunaan.
- Rumus: `terpakai = jumlah pengeluaran pada kategori dan bulan`; `sisa = batas - terpakai`; `persentase = terpakai / batas × 100`.
- Status: **Aman** di bawah 80%; **Mendekati batas** mulai 80% dan di bawah 100%; **Terlewati** pada 100% atau lebih.
- Peringatan status tampil di dashboard. Setelah transaksi pengeluaran berhasil disimpan, notifikasi memberi tahu pengguna jika transaksi membuat budget mendekati atau melewati batas.
- Bila budget belum ditetapkan atau tidak ada transaksi, tampilkan nilai nol dan empty state yang menjelaskan tindakan berikutnya.

#### Penjelasan sisa aman per hari

Nilai ini adalah estimasi rata-rata sisa budget aktif dibagi jumlah hari kalender yang tersisa pada bulan berjalan (termasuk hari ini, sesuai implementasi yang berlaku). Nilai ini **bukan** setoran otomatis dan tidak menambah budget atau tabungan. Jika tidak ada budget aktif atau sisa budget tidak positif, tampilkan Rp0 atau status yang sesuai.

### 6.5 Target tabungan — Wajib

- Pengguna dapat membuat target dengan nama dan jumlah tujuan.
- Pengguna dapat menambahkan setoran kapan saja dan dalam jumlah bertahap, misalnya target Rp100.000 dengan setoran Rp10.000 hari ini dan Rp10.000 minggu depan.
- Pengguna dapat melihat total terkumpul, target, sisa target, dan riwayat setoran.
- Setoran disimpan terpisah dari transaksi pemasukan/pengeluaran; setoran tidak mengurangi saldo dashboard sebagai pengeluaran dan tidak menambah pemasukan.
- Pengguna dapat mengubah/menghapus target dan mengelola setoran sesuai relasi data. Konfirmasi diperlukan sebelum penghapusan yang menghapus riwayat terkait.

### 6.6 Dashboard — Wajib

- Menampilkan ringkasan bulan berjalan: pemasukan, pengeluaran, dan saldo bersih (pemasukan dikurangi pengeluaran).
- Menampilkan progres budget kategori, status peringatan, dan sisa aman per hari.
- Menampilkan tren arus kas sederhana untuk beberapa bulan terakhir.
- Menampilkan transaksi terbaru dan menyediakan akses ke riwayat lebih lama.
- Tanggal dashboard mengikuti tanggal lokal saat ini dan berpindah bulan ketika bulan kalender berganti.
- Setelah penambahan/pengubahan/penghapusan data yang relevan, angka dashboard diperbarui dari data tersimpan.

### 6.7 Notifikasi tindakan — Wajib

- Tindakan tambah transaksi, set budget, tambah/ubah/hapus target tabungan, dan tambah/hapus setoran memberi notifikasi visual mengambang dengan pola yang konsisten dengan notifikasi transaksi.
- Notifikasi menyebut tindakan serta data yang relevan; kegagalan operasi menampilkan pesan error yang ramah dan tidak menampilkan notifikasi sukses.
- Penambahan kategori dikecualikan dari notifikasi mengambang sesuai keputusan produk.
- Suara notifikasi boleh diputar setelah interaksi pengguna mengizinkan audio browser. Kegagalan audio tidak membatalkan penyimpanan data.

## 7. Alur utama

### 7.1 Pengguna baru

1. Membuka aplikasi dan mendaftar.
2. Sistem membuat akun serta kategori bawaan.
3. Pengguna masuk ke dashboard dengan empty state yang memberi arahan untuk mencatat transaksi atau membuat budget.

### 7.2 Mencatat pengeluaran

1. Pengguna membuka form tambah transaksi.
2. Memilih jenis pengeluaran, kategori, nominal, tanggal, dan catatan opsional.
3. Sistem memvalidasi data dan menyimpan transaksi.
4. Dashboard, riwayat transaksi, saldo, dan penggunaan budget diperbarui.
5. Pengguna menerima notifikasi; bila status budget berubah ke mendekati/melewati batas, isi notifikasi menjelaskannya.

### 7.3 Menetapkan dan membaca budget

1. Pengguna memilih kategori pengeluaran, bulan, dan jumlah batas.
2. Sistem menghitung penggunaan dari transaksi kategori/bulan tersebut.
3. Dashboard menunjukkan terpakai, sisa, persentase, dan status.
4. Pengguna dapat mengubah atau menghapus budget.

### 7.4 Mengisi tabungan bertahap

1. Pengguna membuat target dan jumlah tujuan.
2. Pengguna mencatat setoran saat memiliki dana, tanpa jadwal wajib.
3. Progres target dan riwayat setoran bertambah; saldo transaksi tidak berubah karena setoran.

## 8. Aturan bisnis dan validasi

- Semua nominal disimpan sebagai integer Rupiah, bukan floating point.
- Nominal transaksi, budget, target, dan setoran harus bilangan bulat positif. Nol tidak diterima untuk operasi penambahan/pengubahan.
- Tanggal transaksi berupa tanggal kalender yang valid; rentang filter harus masuk akal dan tanggal awal tidak melampaui tanggal akhir.
- Email harus valid dan unik; nama serta kata sandi memiliki batas panjang yang ditetapkan validasi.
- Data yang diakses/diubah harus dimiliki pengguna yang sedang terautentikasi.
- Satu budget unik untuk kombinasi pengguna, kategori, dan bulan. Bulan budget dinormalisasi ke hari pertama bulan tersebut.
- Status penggunaan budget menggunakan nilai persentase tanpa membulatkan sebelum menentukan ambang status.
- Untuk kategori tanpa budget, UI tidak mengarang batas; tampilkan status belum dianggarkan.
- Seluruh tanggal ditampilkan dalam Bahasa Indonesia dan zona waktu antarmuka `Asia/Jakarta`; tanggal transaksi dan waktu pencatatan adalah konsep yang berbeda.

## 9. Persyaratan UI/UX

- Mobile-first dan responsif pada breakpoint Tailwind `sm`, `md`, dan `lg`.
- Desktop memakai navigasi utama yang mudah ditemukan dan grid dashboard; ponsel memakai navigasi bawah berbentuk kapsul serta tombol tambah transaksi yang mudah dijangkau.
- Tabel transaksi berubah menjadi daftar/kartu pada layar sempit.
- Daftar transaksi panjang dapat ditelusuri dengan scroll dan pagination/muat lebih banyak.
- Form memakai label, validasi, fokus keyboard yang jelas, dan target sentuh yang memadai.
- Tampilkan skeleton saat data dimuat, empty state yang memberi langkah selanjutnya, serta pesan error yang menjelaskan cara mencoba lagi.
- Semua teks produk menggunakan Bahasa Indonesia. Nominal menggunakan format `Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR" })` atau format setara tanpa pecahan desimal.
- Palet visual produk: sage, off-white, dan tomato red sebagai aksen.
- Animasi dan suara tidak boleh menghalangi pengguna menyelesaikan operasi; hormati preferensi pengurangan gerakan.

## 10. Persyaratan nonfungsional

### Keamanan dan privasi

- Password di-hash dengan bcrypt dan rahasia ditaruh di environment variable.
- Cookie JWT diberi `httpOnly`, `sameSite`, dan `secure` sesuai lingkungan deployment.
- CORS hanya mengizinkan origin frontend yang dikonfigurasi.
- Terapkan rate limit pada autentikasi, Helmet, validasi Zod untuk input API, dan error handling terpusat.
- Hindari mencatat password, token, atau data finansial sensitif ke log.
- Query transaksi, kategori, budget, dan tabungan selalu dibatasi oleh ID pengguna.

### Keandalan dan pemeliharaan

- Backend menggunakan pemisahan route, controller, dan service.
- Prisma mengelola skema dan migrasi PostgreSQL.
- API memakai prefix `/api/v1` dan format error konsisten.
- Seed menyediakan kategori bawaan serta akun/data demo non-produksi.
- Repo memiliki contoh environment, Docker Compose, dan CI untuk lint/test.

### Aksesibilitas dan kompatibilitas

- Kontrol dapat digunakan dengan keyboard dan memiliki fokus terlihat.
- Status budget tidak hanya dibedakan dengan warna; sertakan label teks.
- Layout tidak boleh overflow horizontal pada ukuran ponsel umum.
- Tampilan harus mendukung browser desktop dan mobile modern.

## 11. Data dan relasi utama

Entitas inti: `users`, `categories`, `transactions`, `budgets`, `savings_goals`, dan `savings_contributions`. Tabel memakai UUID, timestamp `created_at`/`updated_at`, foreign key yang jelas, serta index untuk pencarian berdasarkan pemilik, tanggal, kategori, dan relasi yang sering digunakan. Budget unik pada `(user_id, category_id, month)`. Rincian relasi ada di [ERD](erd.md) dan skema implementasi di `backend/prisma/schema.prisma`.

## 12. API

REST API menggunakan prefix `/api/v1` untuk autentikasi, kategori, transaksi, budget, tabungan, dan ringkasan dashboard. Endpoint terproteksi membutuhkan cookie sesi. Semua body dan query divalidasi Zod; respons sukses serta error memiliki envelope konsisten. Daftar method, path, input, dan respons yang rinci dipelihara di [docs/api.md](api.md).

## 13. Kriteria penerimaan MVP

MVP dianggap siap ditinjau jika semua kondisi berikut terpenuhi:

1. Pengguna dapat mendaftar, masuk, keluar, dan tidak dapat mengakses data pengguna lain.
2. Kategori bawaan tersedia setelah registrasi; kategori baru segera tersedia di pemilih transaksi dan budget.
3. Pengguna dapat membuat, mengubah, menghapus, memfilter, dan menelusuri transaksi lama dengan pagination.
4. Nominal tersimpan sebagai integer dan ditampilkan dengan pemisah ribuan Rupiah.
5. Budget kategori menghitung penggunaan/sisa/persentase dengan benar, termasuk batas 80% dan 100%.
6. Transaksi yang mengubah status budget memperbarui dashboard dan menampilkan peringatan yang sesuai.
7. Target tabungan menerima setoran bertahap; setoran tidak mengubah total pemasukan/pengeluaran.
8. Dashboard menampilkan ringkasan bulan berjalan, grafik arus kas, budget, dan transaksi terbaru.
9. UI dapat digunakan di ponsel dan desktop, serta menyediakan loading, empty, dan error state.
10. Seed demo dapat dijalankan di lingkungan lokal; konfigurasi produksi tidak memakai kredensial demo.
11. Test mencakup perhitungan budget, status peringatan, sisa aman per hari, autentikasi, dan transaksi.
12. Lint, build, dan pipeline CI selesai tanpa error sebelum rilis.

## 14. Pengukuran keberhasilan

Untuk demo dan evaluasi portofolio, ukur keberhasilan dengan alur yang dapat didemonstrasikan:

- Pengguna demo dapat masuk dan menyelesaikan pencatatan transaksi tanpa bantuan.
- Kategori baru langsung muncul pada form yang relevan.
- Perubahan transaksi tercermin pada dashboard dan budget.
- Pengguna dapat menemukan transaksi lebih lama dari daftar riwayat.
- Setoran tabungan memperbarui progres tanpa mengubah saldo arus kas.
- Tidak ada error lintas pengguna pada pengujian isolasi data.

Target numerik penggunaan belum ditetapkan karena belum ada data pengguna produksi.

## 15. Risiko dan mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Cookie lintas domain tidak dikonfigurasi tepat saat deploy | Pengguna gagal login atau sesi tidak bertahan | Uji konfigurasi HTTPS, CORS, `sameSite`, dan domain cookie di staging |
| Daftar transaksi hanya mengambil halaman pertama | Riwayat lama seolah hilang | Tampilkan total, scroll daftar, dan kontrol memuat halaman berikutnya |
| Setoran tabungan tercampur dalam transaksi | Saldo atau laporan arus kas menyesatkan | Simpan kontribusi pada entitas terpisah dan uji agregasi dashboard |
| Seed demo dipakai pada produksi | Risiko kredensial/demo dapat diakses publik | Dokumentasikan akun demo sebagai lokal dan jangan seed pada database publik |
| Tanggal tersimpan dan ditampilkan dengan zona waktu berbeda | Transaksi terlihat bergeser hari | Simpan tanggal transaksi sebagai tanggal kalender dan uji zona `Asia/Jakarta` |

## 16. Asumsi dan keputusan yang perlu dikonfirmasi

- MVP ditujukan untuk satu pengguna per akun dan mata uang Rupiah.
- Zona waktu tampilan adalah `Asia/Jakarta`; tanggal transaksi tidak otomatis diganti berdasarkan waktu pencatatan.
- Budget adalah batas pengeluaran bulanan per kategori. Tabungan adalah target terpisah yang menerima setoran manual kapan saja.
- Peringatan budget dan notifikasi tindakan adalah notifikasi di dalam aplikasi; push notification/email tidak termasuk.
- Foto profil dan pengaturan akun lanjutan belum menjadi kebutuhan MVP. Akun cukup menyediakan identitas dasar dan keluar.
- Batas panjang catatan, nama kategori, serta kebijakan penghapusan berantai harus mengikuti validasi dan foreign key pada implementasi.

## 17. Rencana rilis

1. **Lokal:** jalankan PostgreSQL melalui Docker Compose, migrasi Prisma, seed, lalu frontend dan backend.
2. **Staging:** gunakan database terisolasi, secret baru, CORS dan cookie produksi, lalu jalankan migrasi serta alur uji utama.
3. **Demo publik:** deploy frontend ke Vercel, API ke Railway/Render, dan PostgreSQL terkelola ke Neon/Supabase.
4. **Portofolio:** tambahkan URL demo yang aktif, screenshot desktop/mobile, dan akun demo yang aman setelah deployment diverifikasi.

## 18. Keputusan produk yang tercatat

- Navigasi bawah berbentuk kapsul dipakai di layar kecil; tombol tambah transaksi berada terpisah dari navigasi utama.
- Notifikasi tindakan memakai tampilan mengambang yang sama dengan notifikasi transaksi; kategori baru dikecualikan.
- Riwayat transaksi tidak dibatasi pada lima entri. Daftar dapat di-scroll dan mengambil halaman yang lebih lama.
- Pengisian tabungan bersifat manual dan bertahap; sisa aman per hari hanyalah estimasi budget, bukan mekanisme setor otomatis.
