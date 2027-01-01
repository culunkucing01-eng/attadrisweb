# Product Requirements Document (PRD)

## 1. Ringkasan produk

Platform Web Attadris adalah situs informasi Pesantren Tahfizh Al-Qur’an dan panel internal untuk mengelola publikasi serta PSB. API Hono berjalan pada Cloudflare Workers, data berada di Cloudflare D1, dan frontend adalah SPA React/Vite.

## 2. Masalah yang diselesaikan

- Informasi pesantren dan pengumuman perlu tersedia melalui satu kanal publik.
- Staf memerlukan panel untuk membuat, memperbarui, mengurutkan, dan menerbitkan konten.
- Proses PSB memerlukan formulir daring, nomor pendaftaran, dokumen pendukung, dan alur peninjauan admin.
- Akses data internal dan perubahan penting perlu dibatasi serta dapat diaudit.

## 3. Target pengguna dan cerita pengguna

| Pengguna | Cerita pengguna utama |
|---|---|
| Pengunjung publik | Sebagai pengunjung, saya ingin melihat profil, program, artikel, galeri, pengumuman, dan informasi PSB agar dapat mengenal pesantren. |
| Calon santri / wali | Sebagai calon pendaftar, saya ingin memilih gelombang aktif, mengisi identitas dan kontak wali, mengirim foto/KK/akta, lalu mencatat nomor pendaftaran. |
| Admin Media | Sebagai pengelola konten, saya ingin mengelola tulisan, pengumuman, galeri, profil pengajar/program dan data pendukung agar informasi situs tetap terbaru. |
| Admin PSB | Sebagai petugas PSB, saya ingin memfilter pendaftar, melihat dokumen, memperbarui status, dan mengunduh CSV agar proses seleksi dapat ditangani. |
| Super Admin | Sebagai pemilik sistem, saya ingin mengelola akun dan kontak publik serta meninjau audit log agar akses dan konfigurasi terkendali. |

## 4. Kebutuhan produk berdasarkan modul

### 4.1 Situs publik — diimplementasikan

- Beranda menggabungkan pengumuman aktif, tulisan terbaru, program, pengajar, testimoni, dan pengaturan kontak.
- Profil menampilkan pengantar statis dan data pengajar yang dipublikasikan.
- Daftar/detail program dan tulisan menggunakan slug; tulisan dapat difilter jenis dan dicari.
- Galeri mendukung item foto/video dalam data. Tampilan halaman galeri serta endpoint ada; perilaku pemutaran video bergantung pada URL yang dikelola.
- Kontak WhatsApp dibuat dari nomor pengaturan situs jika tersedia.
- Header dan footer menyediakan navigasi utama, tautan PSB, kontak, dan tautan cepat.
- FAQ terbit ditampilkan sebagai bagian dari halaman Profil; belum ada route FAQ tersendiri.

### 4.2 Artikel dan pengumuman — diimplementasikan

- Admin Media/Super Admin dapat membuat, mengubah, menghapus tulisan dengan tipe `berita`, `kajian`, `artikel`; status `draft`, `published`, `archived`.
- Tulisan publik hanya mengembalikan status `published`.
- Pengumuman dapat dijadwalkan dengan `starts_at`/`ends_at`; beranda API hanya memasukkan pengumuman yang terbit dan masih dalam rentang tanggal.

### 4.3 Profil pesantren — sebagian data dinamis, sebagian statis

- Admin dapat mengelola asatidz, program, testimoni, dan FAQ beserta status publikasi/urutan; FAQ yang terbit ditampilkan di bagian Profil publik.
- Program memiliki curriculum serta `daily_schedule_json`.
- Sejarah, fasilitas, visi, dan misi yang tampil pada frontend masih berisi teks statis atau placeholder; tidak ada tabel/model terpisah untuk keseluruhan profil institusi.

### 4.4 PSB — alur utama diimplementasikan, bergantung pada R2

- Pengunjung melihat gelombang yang statusnya `open` dan berada di antara waktu mulai/akhir.
- Form mengirim identitas calon santri, data wali, alamat, serta dokumen `doc_photo`, `doc_kk`, `doc_akta`.
- Server memvalidasi data dan berkas, mengalokasikan nomor `PSB-<tahun>-<urutan>`, lalu menyimpan pendaftaran.
- Admin PSB/Super Admin dapat melihat dan memfilter data, melihat dokumen, mengganti status, dan ekspor CSV.
- Bukti pendaftaran publik disimpan pada state navigasi dan `sessionStorage` sesi browser, bukan endpoint pencarian server.
- Upload/penyimpanan/pembacaan dokumen memerlukan R2. Karena deklarasi binding masih dikomentari, alur ini belum dapat dianggap aktif di deployment yang tidak mengaktifkan binding.

### 4.5 Panel admin dan autentikasi — diimplementasikan

- Bootstrap satu kali untuk Super Admin pertama; login email/kata sandi.
- JWT Bearer berumur delapan jam; UI menyimpan token pada `localStorage` dan menghapusnya saat 401.
- Pembatasan role dilakukan pada route frontend dan ditegakkan ulang oleh middleware backend.
- CRUD modul, dashboard ringkasan, manajemen pengguna, pengaturan situs, serta audit log tersedia.

## 5. Persyaratan non-fungsional

| Area | Kondisi implementasi / kebutuhan |
|---|---|
| Keamanan autentikasi | PBKDF2 SHA-256 100.000 iterasi dengan salt acak 16 byte; JWT HS256; Worker menolak `JWT_SECRET` yang panjangnya kurang dari 32 byte. Gunakan secret kuat dari Cloudflare secret store; jangan masukkan ke source control. |
| Sesi | Token bertahan delapan jam. Frontend menyimpan token di `localStorage`; mitigasi risiko XSS dan siklus rotasi/invalidasi token tetap perlu ditinjau. |
| Otorisasi | Backend memeriksa token, status akun aktif dan role terkini dari D1 pada setiap permintaan admin. |
| Kinerja edge | API berjalan di Cloudflare Workers; endpoint publik mengirim cache `public, max-age=60, stale-while-revalidate=300`. Performa aktual tergantung D1/R2 dan jaringan. |
| Responsivitas | Frontend menggunakan kelas responsif Tailwind, menu mobile, dan tata letak yang beradaptasi. |
| SEO dasar | Dokumen HTML menetapkan `lang=id`, viewport, theme color dan title; halaman memperbarui `document.title`. SSR, metadata per halaman komprehensif, sitemap, dan structured data tidak ditemukan. |
| Validasi | Backend memvalidasi payload dan batas ukuran berkas; batas rinci pada [FRD](./FRD.md). Validasi frontend tidak menggantikan validasi server. |
| Auditabilitas | Operasi admin tertentu dan login mencatat aktor, tindakan, entitas, metadata, IP Cloudflare, user agent, waktu. |

## 6. Di luar kebutuhan aktif / roadmap

Berikut adalah usulan backlog, **bukan fitur yang sudah aktif**:

1. **Aktifkan R2 dengan aman:** siapkan bucket dan akses Cloudflare, aktifkan binding `MEDIA_BUCKET`, uji upload media, endpoint media publik, unggahan dokumen PSB, pratinjau admin, dan pemulihan kegagalan. Jangan sekadar menghapus komentar konfigurasi tanpa menyiapkan bucket.
2. **Rotasi dan tata kelola secret:** sediakan prosedur pembaruan `JWT_SECRET`, pertimbangkan invalidasi token lama, validasi konfigurasi pada deployment, dan audit secret yang pernah terekspos.
3. **Hardening autentikasi:** evaluasi rate limiting login/bootstrap, kebijakan sesi, proteksi CSRF sesuai model token, dan dampak penyimpanan token browser.
4. **Keandalan PSB:** sediakan halaman pengecekan pendaftaran yang terautentikasi atau berbasis token aman, bukti yang dapat dipulihkan, dan kebijakan retensi/penghapusan dokumen.
5. **Kelengkapan informasi:** konfirmasi konten profil, fasilitas dan kontak; tambah/ubah FAQ melalui modul admin yang sudah ada.
6. **Kualitas publikasi:** evaluasi SEO lebih lengkap, aksesibilitas, sanitasi HTML di semua alur konten, serta perilaku video galeri.
7. **Operasional produksi:** verifikasi konfigurasi Cloudflare Pages/Worker, migrasi D1 remote, CORS `WEB_ORIGIN`, backup, log, dan pemantauan dari dashboard sebelum menyatakan layanan siap.

## 7. Kriteria penerimaan ringkas

- Konten privat/draft tidak muncul pada endpoint publik.
- API admin selalu memeriksa autentikasi dan role server, tidak hanya menyembunyikan menu.
- Form PSB hanya menerima gelombang aktif dan validasi berkas server-side.
- Nomor pendaftaran unik dan urutan tahunan dibatasi 9.999 nomor.
- Fitur yang memakai bucket tidak diklaim siap sebelum binding R2 aktif dan diuji.
- Rahasia hanya berada pada konfigurasi secret yang tepat; tidak ditulis di dokumentasi atau source code.

## 8. Dokumen terkait

- [Project Document](./PD.md)
- [Functional Requirements Document](./FRD.md)
- [Information Architecture](./IA.md)
- [README dan panduan menjalankan](../README.md)
