# Pertanyaan wawancara Sisa.in

1. **Apa masalah yang diselesaikan Sisa.in?**
   Membantu pengguna mencatat arus kas dan menetapkan batas pengeluaran bulanan pada kategori agar lebih mudah mengendalikan pengeluaran.

2. **Bagaimana budget per kategori dihitung?**
   API menjumlahkan transaksi bertipe pengeluaran dalam rentang bulan dan membandingkannya dengan nominal budget kategori pada bulan yang sama.

3. **Bagaimana status peringatan ditentukan?**
   Persentase pemakaian dihitung dari pengeluaran dibagi budget. Di bawah 80% berstatus aman, 80â€“99% mendekati batas, dan 100% ke atas terlampaui.

4. **Mengapa nominal menggunakan integer?**
   Rupiah tidak memerlukan pecahan. Integer mencegah masalah pembulatan floating point dan menyederhanakan validasi jumlah.

5. **Bagaimana sesi pengguna diamankan?**
   Password di-hash dengan bcrypt. JWT disimpan dalam cookie `httpOnly`, sehingga JavaScript halaman tidak dapat membaca token secara langsung.

6. **Bagaimana API memastikan data transaksi milik pengguna yang benar?**
   Middleware memverifikasi sesi, kemudian service mengikat query ke `userId` sesi dan memeriksa kepemilikan kategori sebelum membuat atau mengubah data.

7. **Mengapa backend dibagi menjadi route, controller, dan service?**
   Route menyusun endpoint dan middleware, controller menangani HTTP serta validasi, sedangkan service memuat aturan bisnis dan akses Prisma.

8. **Bagaimana menangani input yang salah?**
   Semua input API diperiksa dengan Zod. Error dikembalikan lewat middleware terpusat dalam struktur JSON yang konsisten.

9. **Apa yang diuji otomatis?**
   Batas status budget, pembagian sisa harian, validasi endpoint autentikasi, dan penolakan akses transaksi tanpa sesi. Integrasi database dapat ditambahkan dengan database pengujian terisolasi.

10. **Apa langkah berikutnya sebelum aplikasi dipakai publik?**
    Deploy ke hosting dengan HTTPS, database terkelola dan secret acak, verifikasi CORS/cookie lintas domain, lalu sediakan akun demo terpisah tanpa data pribadi.
