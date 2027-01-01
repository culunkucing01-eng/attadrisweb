# Attadris Web Platform

Platform web Pesantren Tahfizh Al-Qur’an Attadris: situs publik dan panel administrasi untuk konten serta Penerimaan Santri Baru (PSB).

## Isi repository

```text
attadris-web-platform/
├── api/       # Hono API di Cloudflare Workers, D1 migrations
├── web/       # React + TypeScript + Vite SPA
├── docs/      # Dokumen proyek dalam Bahasa Indonesia
├── AGENT.md   # Konteks dan guardrails untuk AI coding agent
└── README.md
```

## Stack

- **Frontend:** React 19, TypeScript, Vite, React Router, Tailwind CSS; TipTap untuk editor; DOMPurify untuk sanitasi.
- **API:** Hono pada Cloudflare Workers, TypeScript, Wrangler.
- **Database:** Cloudflare D1; database binding `DB`, nama yang dikonfigurasi `attadris`.
- **Media:** Cloudflare R2 diperlukan oleh alur upload/media/berkas PSB. Binding `MEDIA_BUCKET` **dikomentari/nonaktif** di `api/wrangler.toml` saat ini.
- **Hosting frontend:** struktur frontend sesuai SPA statis dan dimaksudkan untuk Cloudflare Pages, tetapi status Pages tidak dikonfirmasi oleh konfigurasi/deployment repository.

## Prasyarat

- Node.js versi LTS yang kompatibel dengan Vite 8 dan Wrangler 4, serta npm.
- Akun Cloudflare dan Wrangler untuk mengakses/men-deploy resource cloud.
- Untuk operasi lokal: dependency worker dan konfigurasi `JWT_SECRET` lokal. Jangan memasukkan `.dev.vars`, `.env.local`, atau secret ke commit.

## Setup dan menjalankan lokal

Install dependency masing-masing package karena tidak ada npm workspace/root package:

```powershell
cd api
npm install
```

Di terminal lain:

```powershell
cd web
npm install
```

Siapkan secret lokal Worker di `api/.dev.vars` (file diabaikan Git), contohnya:

```dotenv
JWT_SECRET=<JWT_SECRET_MINIMAL_32_BYTE>
WEB_ORIGIN=http://localhost:5173
```

Jangan gunakan placeholder literal ini sebagai secret dan jangan menaruh secret produksi pada file yang di-commit.

Terapkan migrasi D1 ke database lokal dari folder `api`:

```powershell
npx wrangler d1 migrations apply attadris --local
```

Jalankan API dan frontend pada dua terminal. Vite mem-proxy `/api/*` ke Worker `http://127.0.0.1:8787` dan menghapus prefix `/api`.

```powershell
# Terminal 1
cd api
npm run dev
```

```powershell
# Terminal 2
cd web
npm run dev
```

Frontend default memakai proxy lokal. Jika memakai Worker lain, buat `web/.env.local` dari `web/.env.example` dan isi `VITE_API_URL` dengan base URL Worker tanpa menambahkan path `/api` kecuali deployment memang dirancang demikian. `VITE_API_URL` adalah konfigurasi publik frontend, bukan tempat menyimpan secret.

**Catatan R2 lokal:** `MEDIA_BUCKET` tidak diaktifkan dalam konfigurasi Wrangler. Endpoint upload/media dan pendaftaran dengan dokumen bergantung pada binding tersebut. Jika binding tidak tersedia, endpoint terkait mengembalikan `503` dengan pesan konfigurasi. Jangan menganggap alur itu berfungsi lokal hanya karena tipe TypeScript mendeklarasikan binding; sediakan konfigurasi/bucket lokal sesuai Wrangler sebelum mengujinya.

Bootstrap awal Super Admin dilakukan sekali dengan `POST /auth/bootstrap`, memakai nama, email valid, dan password minimal 12 karakter. Pastikan secret terkonfigurasi terlebih dahulu; jangan memasukkan kredensial bootstrap ke dokumentasi atau source.

## Perintah pemeriksaan

API:

```powershell
cd api
npm run typecheck
```

Frontend:

```powershell
cd web
npm run lint
npm run build
```

Tidak ada script test otomatis yang terdefinisi di `api/package.json` atau `web/package.json` pada saat dokumen dibuat.

## Deployment produksi

Lakukan deployment hanya setelah mengecek environment, konfigurasi CORS, resource Cloudflare, migrasi dan binding.

1. **D1 remote:** dari `api/`, terapkan migrasi:

   ```powershell
   npx wrangler d1 migrations apply attadris --remote
   ```

2. **Worker secret:** atur secret secara interaktif pada resource Worker, bukan di source control:

   ```powershell
   npx wrangler secret put JWT_SECRET
   ```

   Gunakan nilai acak dan kuat minimal 32 byte. Mengganti secret membuat token yang ditandatangani secret lama tidak dapat diverifikasi.

3. **Konfigurasi Worker:** `api/wrangler.toml` menetapkan Worker `attadrisweb` dan D1 `attadris`; atur `WEB_ORIGIN` untuk domain frontend yang diizinkan. Jangan mengubah target database tanpa meninjau resource dan migrasi.

4. **Bootstrap Super Admin:** setelah API dan D1 siap, panggil `POST /auth/bootstrap` satu kali melalui kanal aman dengan password kuat. Simpan kredensial di password manager.

5. **R2:** bucket `attadris-media` belum terhubung oleh konfigurasi saat ini. Buat/konfirmasi bucket bernama tepat `attadris-media` di dashboard Cloudflare, verifikasi akses, lalu uncomment blok `[[r2_buckets]]` `MEDIA_BUCKET` di `api/wrangler.toml`. Jalankan uji media dan PSB end-to-end sebelum deploy. Jangan mengaktifkan binding hanya dengan menghapus komentar jika bucket belum tersedia.

6. **Deploy Worker:** dari `api/`, setelah review:

   ```powershell
   npm run deploy
   ```

7. **Cloudflare Pages:** build/deploy `web/` sebagai frontend SPA dengan output `dist`; set `VITE_API_URL` pada environment build Pages ke base URL Worker. Pastikan fallback SPA/routing tersedia dan origin frontend sesuai dengan `WEB_ORIGIN`.

Keberadaan konfigurasi target bukan bukti bahwa Worker, D1 remote, R2, atau Pages sudah live. Verifikasi dashboard/log Cloudflare setelah deployment. Jangan melakukan deployment produksi sebagai bagian dari pemeriksaan lokal tanpa persetujuan rilis.

## Dokumentasi

- [Project Document](docs/PD.md)
- [Product Requirements Document](docs/PRD.md)
- [Functional Requirements Document](docs/FRD.md)
- [Information Architecture](docs/IA.md)
- [Instruksi AI coding agent](AGENT.md)
