# Functional Requirements Document (FRD)

Dokumen ini mencatat perilaku yang tampak pada `api/src`, `api/migrations`, dan frontend. Path API di bawah adalah path Worker. Pada development frontend, Vite meneruskan `/api/*` dan menghapus prefix `/api`; pada produksi `VITE_API_URL` menunjuk ke base URL Worker.

## 1. Peran dan aturan lintas endpoint

| Kode akses | Role |
|---|---|
| Publik | Tanpa JWT |
| Konten | `super_admin`, `admin_media` |
| PSB | `super_admin`, `admin_psb` |
| Semua admin | `super_admin`, `admin_media`, `admin_psb` |
| Super Admin | `super_admin` |

- Semua path `/admin/*` memakai middleware autentikasi Bearer dan header `Cache-Control: no-store`.
- Token diverifikasi sebagai JWT HS256; klaim `sub`, `exp`, `role` harus sesuai. Worker memeriksa user masih aktif dan role token cocok dengan role terkini dari D1.
- Error umum admin: `401` tanpa token, token salah/kedaluwarsa, klaim invalid, atau akun tidak aktif/role berubah; `403` role tidak berizin. `JWT_SECRET` konfigurasi buruk di middleware menghasilkan `500`.
- CORS mengizinkan origin yang tercantum di `WEB_ORIGIN` (dipisahkan koma); origin lokal hanya diterima ketika request menuju localhost/127.0.0.1. Method: GET, POST, PATCH, DELETE, OPTIONS. Header: Content-Type, Authorization.
- Kesalahan dari constraint D1 atau binding yang tidak tersedia tidak selalu diterjemahkan menjadi response JSON khusus; jangan mengasumsikan semua kegagalan infrastruktur menghasilkan status tertentu.

## 2. Endpoint API

### 2.1 Health dan autentikasi

| Method & path | Akses | Request | Sukses | Error penting |
|---|---|---|---|---|
| `GET /health` | Publik | — | `200 { "status": "ok" }` | — |
| `POST /auth/bootstrap` | Publik, hanya sebelum ada user | JSON `{name,email,password}`; nama minimal 2 karakter, email valid, password minimal 12 karakter | `201 {user,token,token_type:"Bearer"}`; role user pertama `super_admin` | `400` input tidak valid; `409` bootstrap sudah dilakukan/berlomba; `503` secret JWT tidak tersedia atau kurang dari 32 byte |
| `POST /auth/login` | Publik | JSON `{email,password}` | `200 {user,token,token_type:"Bearer"}` | `400` input invalid; `401` kredensial salah atau akun nonaktif; `503` secret JWT tidak valid |

Token berlaku 8 jam. Login mencatat `last_login_at` dan event audit. Bootstrap memeriksa tabel user kosong, lalu melakukan insert kondisional untuk mengurangi risiko dua bootstrap bersamaan.

### 2.2 Endpoint konten publik

Semua endpoint GET konten memberi `Cache-Control: public, max-age=60, stale-while-revalidate=300`.

| Method & path | Request / filter | Sukses | Error penting |
|---|---|---|---|
| `GET /home` | — | `200 {announcements,posts,programs,teachers,testimonials,contacts}`; jumlah hasil masing-masing dibatasi di query backend | Error infrastruktur D1 |
| `GET /posts` | Query `page` (default 1), `limit` (default 20, maksimum 100), `type` (`berita`/`kajian`/`artikel`), `q` (maks. 100 karakter) | `200 {data:[...],pagination:{page,limit,total}}` | `400` tipe atau query pencarian invalid |
| `GET /posts/:slug` | Slug tulisan terbit | `200 {data:post}` | `404` post tidak ditemukan atau belum terbit |
| `GET /programs` | — | `200 {data:[program terbit]}` termasuk kurikulum dan jadwal JSON | Error infrastruktur D1 |
| `GET /programs/:slug` | Slug program terbit | `200 {data:program}` | `404` program tidak ditemukan/belum terbit |
| `GET /teachers` | — | `200 {data:[pengajar terbit]}` | Error infrastruktur D1 |
| `GET /gallery` | Query `page` (default 1), `limit` (default 20, maksimum 100) | `200 {data:[item],pagination:{page,limit,total}}`; termasuk `media_type`, `video_url` | Error infrastruktur D1 |
| `GET /psb/waves` | — | `200 {data:[gelombang yang status open dan tanggalnya aktif]}` | Error infrastruktur D1 |
| `GET /faqs` | — | `200 {data:[FAQ terbit]}` | Error infrastruktur D1 |
| `GET /media/*` | Key harus diawali `media/`; segmen `..` ditolak | `200` byte gambar dengan content type image/jpeg, image/png, atau image/webp; cache 1 jam | `404` key invalid/tidak ada; `415` content type tidak didukung; `503` binding R2 tidak dikonfigurasi. |
| `POST /psb/register` | Multipart: `wave_id`, `applicant_name`, `guardian_name`, `guardian_phone`, `address`, opsional `applicant_birth_date`, opsional `applicant_gender`; wajib file `doc_photo`, `doc_kk`, `doc_akta` | `201 {id,registration_no,status:"submitted"}` | `400` multipart/field/file invalid; `409` gelombang tidak aktif atau nomor tahunan habis; `503` binding R2 tidak dikonfigurasi; kegagalan R2/D1 lain dapat menghasilkan error infrastruktur |

Aturan pendaftaran lebih rinci pada bagian alur PSB. Endpoint pendaftaran menyimpan file ke R2 sebelum insert pendaftaran; jika operasi di dalam blok penyimpanan/gagal, kode mencoba menghapus object yang telah diunggah.

### 2.3 CRUD admin generik

Untuk setiap resource di tabel berikut, tersedia:

| Method & path | Akses | Request | Sukses | Error penting |
|---|---|---|---|---|
| `GET /admin/{resource}?limit=&offset=` | Role tabel | Query: limit default 50, maksimum 100; offset default 0 | `200 {data:[...],limit,offset}` | `401`, `403` |
| `POST /admin/{resource}` | Role tabel | JSON object dengan field yang diizinkan; required tercantum di bawah | `201 {id,changes}` | `400` JSON/field/required/boolean invalid; constraint D1 (mis. unique slug) dapat gagal |
| `PATCH /admin/{resource}/:id` | Role tabel | JSON object parsial, minimal satu field, hanya field diizinkan | `200 {id,changes}` | `400` JSON/field kosong/tipe invalid; `404` record tidak ada |
| `DELETE /admin/{resource}/:id` | Role tabel | — | `204` tanpa body | `404` record tidak ada; constraint FK dapat menolak |

Field boolean pada generic CRUD menerima `true`/`false` atau `1`/`0`. Field lain hanya menerima string, angka, atau null. Kehadiran field required saat create dicek; validasi semantik tambahan ditentukan constraint D1. PATCH yang menyentuh `status` atau `is_published` direkam sebagai `STATUS_CHANGE`.

| Resource path | Tabel | Akses | Field create wajib | Field yang dapat dikelola (termasuk opsional) |
|---|---|---|---|---|
| `/admin/posts` | `posts` | Konten | `slug,title,content,type` | `slug,title,excerpt,content,type,status,cover_image_key,published_at` |
| `/admin/announcements` | `announcements` | Konten | `title,content` | `title,content,is_published,starts_at,ends_at` |
| `/admin/gallery` | `gallery_items` | Konten | `title,image_key` | `title,description,image_key,alt_text,category,sort_order,is_published,media_type,video_url` |
| `/admin/teachers` | `teachers` | Konten | `name` | `name,title,biography,photo_key,sort_order,is_published` |
| `/admin/programs` | `programs` | Konten | `slug,title,description` | `slug,title,description,image_key,curriculum,daily_schedule_json,sort_order,is_published` |
| `/admin/testimonials` | `testimonials` | Konten | `name,relationship,quote` | `name,relationship,quote,photo_key,sort_order,is_published` |
| `/admin/faqs` | `faqs` | Konten | `question,answer` | `question,answer,category,sort_order,is_published` |
| `/admin/psb/waves` | `psb_waves` | PSB | `name,academic_year,registration_starts_at,registration_ends_at` | Field wajib dan `status` |
| `/admin/site_settings` | `site_settings` | Super Admin | `key,value` | `key,value`; primary key adalah `key` |

Create/update/delete CRUD menulis audit log. Pada resource dengan actor metadata, server mengisi `created_by`, `author_id`, atau `updated_by`; client tidak dapat mengirim field tersebut melalui allowlist.

### 2.4 Endpoint admin khusus

| Method & path | Akses | Request | Sukses | Error penting |
|---|---|---|---|---|
| `GET /admin/dashboard` | Semua admin | — | `200 {posts,psb_registrations,pending_psb_registrations,open_psb_waves,active_users}` | `401`, `403` |
| `POST /admin/media/upload` | Konten | Multipart file field `file` | `201 {key,content_type,size}` | `400` file kosong/lebih dari 10 MB; `415` MIME tidak didukung atau isi tidak cocok dengan MIME; `503` binding R2 tidak dikonfigurasi |
| `GET /admin/psb/registrations?limit=&offset=&status=&wave_id=&q=` | PSB | Filter status/gelombang; `q` opsional mencari nomor pendaftaran, nama calon, nama/telepon wali (maks. 100 karakter); halaman default 50, maksimum 100 | `200 {data,limit,offset}`, termasuk data wali, status, catatan dan key dokumen | `400` `q` lebih dari 100 karakter; `401`, `403` |
| `GET /admin/psb/registrations/:id/documents/:kind` | PSB | `kind`: `photo`, `kk`, atau `akta` | `200` stream dokumen, cache `private, no-store` | `404` jenis/record/key/object tidak ada; `415` tipe bukan JPEG/PNG/WebP/PDF; `503` binding R2 tidak dikonfigurasi |
| `PATCH /admin/psb/registrations/:id/status` | PSB | JSON `{status,notes?}`; status `submitted`, `reviewing`, `accepted`, `rejected`, `withdrawn`; kirim `notes` string kosong untuk menghapus catatan | `200 {id,status}` | `400` status/catatan invalid; `404` pendaftaran tidak ditemukan |
| `GET /admin/audit-logs?limit=&offset=&entity_type=&actor_id=` | Super Admin | Filter opsional; default 50, maksimum 100 | `200 {data,limit,offset}` | `401`, `403` |
| `GET /admin/users?limit=&offset=` | Super Admin | Pagination | `200 {data,limit,offset}`; tidak mengirim hash password | `401`, `403` |
| `POST /admin/users` | Super Admin | JSON `{email,name,password,role,is_active?}`; password min 12; role salah satu dari 3 role | `201 {id,changes}` | `400` data invalid; konflik email dapat ditolak D1 |
| `PATCH /admin/users/:id` | Super Admin | JSON parsial `{email?,name?,password?,role?,is_active?}` | `200 {id,changes}` | `400` field/data invalid atau kosong; `404` user tidak ada; `409` mencegah pencabutan akses sendiri atau menonaktifkan Super Admin aktif terakhir |
| `DELETE /admin/users/:id` | Super Admin | — | `204` | `404` user tidak ada; `409` tidak boleh menghapus diri sendiri atau Super Admin aktif terakhir |

Jumlah Super Admin aktif dijaga minimal satu. Perubahan user menyimpan field audit tanpa memasukkan hash password ke metadata. Perubahan status/catatan PSB ditulis sebagai `STATUS_CHANGE` dengan daftar nama field dan status terbaru; isi catatan internal tidak dimasukkan ke metadata audit.

## 3. Skema Cloudflare D1

Sumber kebenaran skema adalah migrations berurutan `0001_init.sql`, `0002_psb_documents.sql`, dan `0003_public_page_content.sql`. Semua primary key utama berupa `TEXT`; waktu umumnya disimpan sebagai teks ISO UTC dengan default SQLite `strftime`.

| Tabel | Kolom utama dan aturan |
|---|---|
| `users` | `id`, `email` (unik, case-insensitive), `password_hash`, `name`, `role` (`super_admin`/`admin_media`/`admin_psb`), `is_active` (0/1), `last_login_at`, `created_at`, `updated_at`. |
| `site_settings` | `key` PK, `value`, `updated_by`, `updated_at`. |
| `announcements` | `id`, `title`, `content`, `is_published` (0/1), `starts_at`, `ends_at`, `created_by`, `updated_by`, timestamps. |
| `posts` | `id`, `slug` unik, `title`, `excerpt`, `content`, `type` (`berita`/`kajian`/`artikel`), `status` (`draft`/`published`/`archived`), `cover_image_key`, `published_at`, `author_id`, timestamps. |
| `gallery_items` | `id`, `title`, `description`, `image_key`, `alt_text`, `category`, `sort_order`, `is_published`, `created_by`, timestamps; migrasi 0003 menambah `media_type` (`photo`/`video`, default `photo`) dan `video_url`. |
| `teachers` | `id`, `name`, `title`, `biography`, `photo_key`, `sort_order`, `is_published`, timestamps. |
| `programs` | `id`, `slug` unik, `title`, `description`, `image_key`, `sort_order`, `is_published`, timestamps; migrasi 0003 menambah `curriculum`, `daily_schedule_json`. |
| `psb_waves` | `id`, `name`, `academic_year`, `registration_starts_at`, `registration_ends_at`, `status` (`draft`/`open`/`closed`), `created_by`, timestamps; akhir harus >= awal. |
| `psb_registrations` | `id`, `wave_id`, `registration_number` unik, `applicant_name`, `applicant_birth_date`, `applicant_gender` (`male`/`female`/NULL), `guardian_name`, `guardian_phone`, `address`, `status` (`submitted`/`reviewing`/`accepted`/`rejected`/`withdrawn`), `notes`, `reviewed_by`, `reviewed_at`, timestamps. Migrasi 0002 menambahkan `doc_photo_key`, `doc_kk_key`, `doc_akta_key`. |
| `psb_registration_sequences` | `year` PK, `last_number` integer 1–9999 untuk nomor urut PSB per tahun. |
| `testimonials` | `id`, `name`, `relationship`, `quote`, `photo_key`, `sort_order`, `is_published`, timestamps. |
| `faqs` | `id`, `question`, `answer`, `category`, `sort_order`, `is_published`, timestamps. Sudah dibuat pada migrasi `0001_init.sql`; tidak membutuhkan migrasi tambahan untuk menampilkan FAQ. |
| `audit_logs` | `id`, `actor_id`, `action` (`CREATE`/`UPDATE`/`DELETE`/`STATUS_CHANGE`/`LOGIN`), `entity_type`, `entity_id`, `metadata_json`, `ip_address`, `user_agent`, `created_at`. |

### Relasi dan integritas referensial

- `site_settings.updated_by` → `users.id` (`ON DELETE SET NULL`).
- `announcements.created_by` dan `updated_by` → `users.id` (`SET NULL`).
- `posts.author_id` → `users.id` (`SET NULL`).
- `gallery_items.created_by` → `users.id` (`SET NULL`).
- `psb_waves.created_by` → `users.id` (`SET NULL`).
- `psb_registrations.wave_id` → `psb_waves.id` (`ON DELETE RESTRICT`); gelombang yang memiliki pendaftaran tidak dapat dihapus begitu saja.
- `psb_registrations.reviewed_by` dan `audit_logs.actor_id` → `users.id` (`SET NULL`).
- Indeks dibuat untuk filter status/tanggal publikasi, urutan konten, gelombang/status pendaftar, serta audit log.

## 4. Alur bisnis utama

### 4.1 Bootstrap Super Admin

1. Operator mengatur `JWT_SECRET` sebagai Cloudflare Worker secret, minimal 32 byte; nilainya tidak ditulis pada repository.
2. Panggil `POST /auth/bootstrap` sekali dengan nama, email, password minimal 12 karakter.
3. Server memvalidasi payload dan memastikan tabel `users` kosong.
4. Password di-hash menggunakan PBKDF2 SHA-256, salt acak 16 byte, 100.000 iterasi; hash yang tersimpan berbentuk `pbkdf2-sha256$100000$<salt-base64>$<digest-base64>`.
5. User pertama dibuat sebagai `super_admin`, audit `CREATE` ditulis, kemudian server mengembalikan token.
6. Panggilan bootstrap selanjutnya menerima `409`. Buat admin berikutnya melalui panel Super Admin.

### 4.2 Login dan sesi JWT

1. Frontend mengirim email dan password ke `POST /auth/login`.
2. Server mencari email tanpa membedakan kapitalisasi, memeriksa akun aktif, dan membandingkan hash.
3. Server memperbarui `last_login_at`, menulis audit `LOGIN`, menandatangani JWT HS256 dengan masa berlaku 8 jam.
4. Frontend menyimpan token pada `localStorage` dengan key `attadris_access_token`; saat dimuat, UI membaca klaim untuk menampilkan user.
5. Setiap permintaan admin mengirim Bearer token. Backend memverifikasi token dan role aktif di D1.
6. Jika mendapat 401, client menghapus token dan mengarahkan ke `/admin/login`. Logout juga menghapus token lokal.

**Batas runtime:** implementasi menetapkan 100.000 iterasi PBKDF2. Jangan menaikkannya tanpa pengukuran pada Cloudflare Workers karena biaya komputasi dapat melewati batas/anggaran CPU runtime. Nilai ini bukan parameter yang bisa diberikan client.

### 4.3 CRUD konten

1. Pengguna masuk dengan role konten yang sesuai.
2. UI mengirim CRUD ke `/admin/...`; backend menerapkan allowlist field, memvalidasi JSON dan role, lalu mengikat parameter SQL.
3. Data publik dibatasi dengan status publikasi. Endpoint publik tidak mengembalikan draft/record tersembunyi.
4. Backend menulis audit log; pengubahan `status`/`is_published` diklasifikasikan `STATUS_CHANGE`.
5. Konten yang menyimpan key media memerlukan bucket aktif untuk unggah dan penyajian media.

### 4.4 PSB

1. Admin membuat gelombang dalam status draft; atur tanggal dan ubah status menjadi `open`.
2. Publik melihat gelombang yang berstatus terbuka dan tanggal aktif melalui `GET /psb/waves`.
3. Form memvalidasi field di browser lalu mengirim multipart. Gambar diperkecil/dikonversi ke WebP di browser; file non-gambar tidak dikompresi. Setiap file harus <= 5 MiB setelah pemrosesan.
4. Server memvalidasi: nama calon/wali minimal 2 karakter; telepon wali minimal 6; alamat minimal 5; gender kosong atau `male`/`female`; tanggal lahir jika diisi berformat `YYYY-MM-DD`; ketiga file wajib, ukuran >0 dan <=5 MiB, MIME JPEG/PNG/WebP/PDF.
5. Server mengecek ulang gelombang dan waktu, mengalokasikan nomor tahunan sampai maksimal 9999, menyimpan dokumen dengan key di bawah `psb/<registration-id>/`, lalu menyimpan data pendaftaran dengan status awal `submitted`.
6. Client menampilkan nomor dan nama dari response lalu menyimpan ringkasan bukti di `sessionStorage`. Bukti bukan hasil lookup server dan dapat hilang saat sesi browser berakhir.
7. Admin PSB memfilter pendaftar, melihat file melalui endpoint terlindungi, memperbarui status/catatan, dan mengekspor hasil filter sebagai CSV.
8. R2 harus terikat pada runtime untuk langkah penyimpanan dan pratinjau. Jika binding tidak dikonfigurasi, upload, penyajian media, registrasi berkas, dan pratinjau dokumen merespons `503` dengan pesan konfigurasi yang jelas. `MEDIA_BUCKET` masih dikomentari di `api/wrangler.toml`.

## 5. Batas dan validasi teknis tambahan

- Pagination endpoint publik: page default 1, limit default 20, maksimum 100; admin: limit default 50, maksimum 100, offset default 0. Nilai invalid kembali ke default.
- Pencarian tulisan dibatasi 100 karakter; jenis tulisan dibatasi pada tiga nilai yang didukung.
- Upload admin: maksimal 10 MiB; MIME JPEG, PNG, WebP, PDF, MP4. Endpoint media publik hanya menyajikan gambar JPEG/PNG/WebP; route dokumen PSB admin menerima JPEG/PNG/WebP/PDF.
- Handler upload memeriksa signature awal file agar isi cocok dengan MIME yang dinyatakan; validasi MIME/ukuran di browser hanya untuk UX dan tidak menggantikan pemeriksaan server.
- Nilai role, status, jenis tulisan, publikasi dan relasi juga dilindungi constraint D1.
- Kode menggunakan prepared statement untuk parameter nilai query; nama tabel/field CRUD berasal dari definisi resource statis dan allowlist.
- Frontend menggunakan `dompurify` untuk sanitasi pada konten HTML yang dirender; jangan memasukkan HTML mentah tanpa sanitasi.
- Tidak ada mekanisme rate limiting yang tampak pada source API saat dokumentasi dibuat.

## 6. Dokumen terkait

- [Project Document](./PD.md)
- [Product Requirements Document](./PRD.md)
- [Information Architecture](./IA.md)
- [README](../README.md)
