# Dokumen Proyek (Project Document)

- **Nama proyek:** Platform Web Pesantren Attadris
- **Status dokumen:** Berdasarkan implementasi dalam repository saat ini
- **Bahasa:** Indonesia

## 1. Latar belakang

Platform ini menyediakan situs publik untuk menyampaikan informasi Pesantren Attadris dan panel admin untuk mengelola konten serta penerimaan santri baru (PSB). Backend menyediakan API pada Cloudflare Workers, dengan data relasional di D1. Konten publik dan proses admin dipisahkan berdasarkan status publikasi serta peran pengguna.

## 2. Tujuan

- Menyatukan informasi profil, program pendidikan, tulisan, galeri, pengumuman, dan PSB dalam satu situs.
- Memungkinkan staf berwenang mengelola konten tanpa mengubah kode frontend.
- Menerima pendaftaran PSB beserta data calon santri dan dokumen pendukung.
- Membatasi akses data admin berdasarkan autentikasi dan peran.
- Menyimpan perubahan penting dalam log audit.

## 3. Ruang lingkup

### Termasuk (in-scope)

- Situs publik React dengan halaman beranda, profil, program, tulisan, galeri, dan PSB.
- API publik untuk konten, informasi gelombang, pendaftaran, dan media.
- Login admin, bootstrap Super Admin satu kali, JWT, manajemen pengguna, dan pembatasan peran.
- CRUD admin untuk tulisan, pengumuman, galeri, pengajar, program, testimoni, FAQ, gelombang PSB, dan pengaturan situs.
- Peninjauan pendaftar PSB, pembaruan status, pratinjau dokumen, ekspor CSV, dashboard, dan log audit.
- Migrasi skema D1 yang ada pada `api/migrations`.

### Tidak termasuk / belum terbukti aktif

- Konfirmasi atau pelacakan status pendaftaran oleh calon santri melalui API publik; bukti pendaftaran frontend hanya disimpan di `sessionStorage` browser.
- Pembayaran, notifikasi otomatis, integrasi email, atau integrasi CRM.
- CMS untuk riwayat pendirian, fasilitas, dan visi/misi lengkap. Beberapa teks halaman profil masih berupa konten statis/placeholder.
- Halaman publik khusus untuk FAQ. Endpoint dan pengelolaan FAQ ada, tetapi rute halaman publik frontend tidak ada.
- Penyimpanan media produksi yang dapat dipastikan aktif. Kode menggunakan `MEDIA_BUCKET`, tetapi binding R2 dikomentari di konfigurasi Worker.
- Klaim bahwa situs atau Worker sedang live. Konfigurasi deployment bukan bukti deployment aktif.

## 4. Stakeholder dan peran pengguna

| Peran | Tujuan / akses yang tampak pada produk |
|---|---|
| Publik | Membaca konten yang dipublikasikan, melihat informasi PSB dan menghubungi pesantren melalui tautan WhatsApp bila nomor tersedia. |
| Calon santri / wali | Mengisi pendaftaran pada gelombang yang terbuka, mengirim data dan tiga dokumen, memperoleh nomor pendaftaran dan menghubungi admin PSB. |
| Admin Media (`admin_media`) | Mengelola konten dan media, termasuk tulisan, pengumuman, galeri, profil, program, pengajar, testimoni, FAQ; melihat dashboard. |
| Admin PSB (`admin_psb`) | Mengelola gelombang, melihat pendaftar dan dokumen, mengubah status pendaftaran, mengekspor CSV; melihat dashboard. |
| Super Admin (`super_admin`) | Akses admin penuh; termasuk pengaturan situs, pengguna, log audit, serta modul konten dan PSB. |

Peran tambahan seperti wali login atau santri login tidak ditemukan dalam kode.

## 5. Arsitektur teknis aktual

```text
Browser
  └─ React 19 + TypeScript + Vite + React Router + Tailwind CSS
       └─ HTTP API (VITE_API_URL; saat lokal Vite proxy /api)
            └─ Cloudflare Worker: Hono
                 ├─ Cloudflare D1: binding DB, database bernama attadris
                 └─ Cloudflare R2: binding MEDIA_BUCKET diperlukan oleh kode,
                    tetapi deklarasinya saat ini dikomentari
```

- **Frontend:** aplikasi SPA React/Vite berada di `web/`. Konfigurasi dan kode cocok untuk frontend statis; Cloudflare Pages adalah target deployment yang dimaksud, tetapi repository ini tidak berisi konfigurasi Pages yang membuktikan deployment aktif.
- **Backend:** Hono di Cloudflare Workers, entry point `api/src/index.ts`; konfigurasi `api/wrangler.toml` menetapkan nama Worker `attadrisweb`.
- **Database:** Cloudflare D1 melalui binding `DB`, dengan migrations directory `api/migrations` dan nama database `attadris`.
- **Media:** kode upload dan serving menggunakan binding `MEDIA_BUCKET`. Blok `[[r2_buckets]]` untuk `attadris-media` di `api/wrangler.toml` dinonaktifkan dengan komentar. Fitur yang membutuhkan bucket tidak boleh dianggap siap di lingkungan tanpa binding R2.
- **Autentikasi:** JWT HS256 delapan jam; kata sandi di-hash PBKDF2-HMAC-SHA-256 dengan 100.000 iterasi.

## 6. Status deployment dan repository

- Konfigurasi Worker menyatakan target bernama `attadrisweb` dan D1 `attadris`; nama tersebut adalah **konfigurasi**, bukan verifikasi bahwa deployment aktif.
- Repository lokal memiliki remote Git `origin` ke `https://github.com/culunkucing01-eng/attadrisweb.git`. Branch lokal ketika dokumentasi ini diperiksa adalah `main` yang melacak `origin/main`.
- Keberadaan remote atau berkas konfigurasi tidak membuktikan keadaan deployment GitHub, Cloudflare Workers, D1 remote, maupun Pages. Periksa dashboard/log deployment secara terpisah sebelum menyatakan produksi live.
- Binding R2 masih nonaktif di konfigurasi. Aktifkan hanya setelah bucket disiapkan dan pengaturan Cloudflare terkait siap.

## 7. Peta dokumentasi

- [PRD — kebutuhan produk](./PRD.md)
- [FRD — kebutuhan fungsional, API, dan data](./FRD.md)
- [IA — arsitektur informasi dan sitemap](./IA.md)
- [README — setup dan deployment](../README.md)
- [AGENT — panduan AI coding agent](../AGENT.md)
