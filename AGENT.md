# Konteks untuk AI Coding Agent

## Ringkasan proyek

Attadris adalah monorepo dua package: frontend SPA React/Vite pada `web/` dan API Hono Cloudflare Worker pada `api/`. API menyimpan data di D1 (`DB`, database terkonfigurasi `attadris`), menerapkan role admin, serta menggunakan R2 (`MEDIA_BUCKET`) untuk media dan dokumen PSB. Binding R2 sedang dikomentari pada `api/wrangler.toml`; kode yang bergantung pada binding itu belum operasional di environment tanpa R2.

Baca dokumen sesuai pekerjaan:

- Perubahan arsitektur, deployment, atau ruang lingkup: [docs/PD.md](docs/PD.md).
- Kebutuhan pengguna/modul dan batas implementasi: [docs/PRD.md](docs/PRD.md).
- API, authorization, validasi, serta skema D1: [docs/FRD.md](docs/FRD.md).
- Route, navigasi, dan alur publik/admin: [docs/IA.md](docs/IA.md).
- Setup dan deployment: [README.md](README.md).

## Struktur penting

- `api/src/index.ts`: Hono app, CORS, health, mounting routes.
- `api/src/routes/auth.ts`: bootstrap dan login.
- `api/src/routes/public.ts`: endpoint publik dan registrasi PSB.
- `api/src/routes/admin.ts`: generic CRUD dan endpoint admin.
- `api/src/middleware/auth.ts`: JWT, status user aktif, pemeriksaan role.
- `api/src/utils/crypto.ts`: hash/verifikasi kata sandi PBKDF2.
- `api/src/utils/audit.ts`: pencatatan audit.
- `api/migrations/`: migrasi D1 berurutan; selalu tambah migrasi baru untuk perubahan schema.
- `api/wrangler.toml`: nama Worker, D1 binding, dan (saat ini dinonaktifkan) R2.
- `web/src/App.tsx`: routing publik dan role-based admin routes.
- `web/src/components/public/`: layout, header/footer dan navigasi publik.
- `web/src/components/admin/`: layout dan komponen CRUD admin.
- `web/src/pages/`: halaman publik dan admin.
- `web/src/lib/api.ts`, `adminApi.ts`, `publicApi.ts`: transport dan client API.
- `web/src/context/`: session UI dan user auth.

## Konvensi implementasi

- Ikuti TypeScript strict dan tipe yang sudah ada; hindari `any`, type assertion yang tidak perlu, dan payload tak tervalidasi.
- Pertahankan perubahan kecil dan sesuai pola folder. Gunakan helper API/CRUD yang ada sebelum menambahkan duplikasi.
- Worker: gunakan prepared statements untuk nilai SQL, validasi input server-side, batasi field CRUD melalui allowlist, dan terapkan otorisasi pada backend. UI route guard bukan pengganti pemeriksaan backend.
- Perubahan endpoint harus menjaga konsistensi path, status response, types client, UI pemanggil, serta dokumentasi FRD.
- React: gunakan pola komponen/hooks yang ada, pertahankan state loading/error/empty dan aksesibilitas interaksi.
- Teks UI dan dokumentasi produk menggunakan Bahasa Indonesia; ikuti format file setempat.
- Konten HTML yang dirender harus melalui sanitasi DOMPurify sesuai pola yang ada.
- Hindari perubahan dependency kecuali dibutuhkan; package di `api/` dan `web/` dikelola terpisah.

## Pemeriksaan sebelum commit

Jalankan pemeriksaan package yang tersentuh (tidak ada test script otomatis yang terdefinisi sekarang):

```powershell
cd api
npm run typecheck
```

```powershell
cd web
npm run lint
npm run build
```

Untuk perubahan schema, terapkan semua migrasi ke D1 lokal dan verifikasi alur yang terdampak:

```powershell
cd api
npx wrangler d1 migrations apply attadris --local
```

Untuk perubahan konfigurasi Worker, periksa bundle tanpa deployment produksi:

```powershell
cd api
npx wrangler deploy --dry-run
```

Deployment langsung (`npm run deploy`) hanya untuk rilis yang disetujui; jangan jalankan sebagai cek rutin atau tanpa izin eksplisit. Tidak ada kewajiban menjalankan deploy produksi sebelum commit.

## Guardrails wajib

1. Jangan pernah hardcode, mencetak, menyalin, atau mendokumentasikan secret, password, token, `.dev.vars`, atau nilai `JWT_SECRET`. Gunakan placeholder seperti `<JWT_SECRET>` dan `<PASSWORD>`.
2. PBKDF2 saat ini tepat 100.000 iterasi. Jangan menaikkannya tanpa evaluasi runtime Cloudflare Workers dan pengukuran CPU.
3. Jangan mengubah skema D1 hanya di kode/model. Buat migration SQL baru bernomor, jangan mengedit migration yang sudah diterapkan.
4. Jangan mengaktifkan kembali `[[r2_buckets]]` sebelum bucket disiapkan dan R2 aktif/terkonfigurasi di dashboard Cloudflare. Sesudah aktivasi, uji upload, serving, dokumen privat dan rollback.
5. Jangan mengklaim fitur atau deployment aktif hanya dari route/kode/config. Bedakan implementasi, dependency yang belum tersedia, dan rencana.
6. Jangan mencatat data sensitif pendaftar PSB di log atau audit metadata; minimalkan salinan dokumen dan data pribadi.
7. Jangan melemahkan auth, role checks, validasi input, cache policy endpoint admin (`no-store`), CORS, atau sanitasi konten.
8. Perubahan auth perlu mempertimbangkan token yang tersimpan di `localStorage`, masa JWT 8 jam, akun nonaktif, dan pemeriksaan role server-side.
9. Migrasi dan deployment remote dapat mengubah resource nyata; lakukan hanya dengan persetujuan serta target yang sudah diverifikasi.

## Tanggung jawab dokumentasi

Perbarui [docs/FRD.md](docs/FRD.md) saat API, validasi, role, atau schema berubah; [docs/IA.md](docs/IA.md) ketika routing/navigasi berubah; [docs/PRD.md](docs/PRD.md) saat fitur/roadmap berubah; [docs/PD.md](docs/PD.md) saat arsitektur atau ruang lingkup berubah; dan [README.md](README.md) saat setup/deployment berubah.
