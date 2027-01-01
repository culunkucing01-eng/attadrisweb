# Information Architecture (IA)

Peta berikut diambil dari routing frontend pada `web/src/App.tsx`, navigasi publik, sidebar admin, dan endpoint API. FAQ tampil sebagai bagian dari halaman Profil; tidak memiliki route terpisah.

## 1. Sitemap publik

```mermaid
flowchart TD
    Home["/ — Beranda"]
    Profile["/profil — Profil pesantren"]
    FAQ["Bagian FAQ pada /profil"]
    Programs["/program — Daftar program"]
    ProgramDetail["/program/:slug — Detail program"]
    Posts["/tulisan — Daftar tulisan"]
    PostDetail["/tulisan/:slug — Detail tulisan"]
    Gallery["/galeri — Galeri"]
    PSB["/psb — Informasi dan formulir PSB"]
    Receipt["/psb/bukti/:registrationNo — Bukti sesi pendaftaran"]
    AdminLogin["/admin/login — Login admin"]
    NotFound["* — Halaman tidak ditemukan"]

    Home --> Profile
    Profile --> FAQ
    Home --> Programs
    Programs --> ProgramDetail
    Home --> Posts
    Posts --> PostDetail
    Home --> Gallery
    Home --> PSB
    PSB --> Receipt
    Home --> AdminLogin
    Profile --> PSB
    Programs --> PSB
    Posts --> PSB
    Gallery --> PSB
    Home -. rute tak dikenal .-> NotFound
```

### Navigasi global publik

- **Header bar atas:** status pengumuman aktif/loading/error, kontak WhatsApp PSB (bila dikonfigurasi), alamat, tautan profil/galeri/PSB.
- **Navigasi utama:** Beranda, Profil, Program, Tulisan, Galeri, PSB; CTA daftar/info PSB; tautan Admin.
- **Footer:** informasi pesantren, tautan cepat PSB/Program/Galeri, tautan Profil/Tulisan, WhatsApp PSB/Humas bila tersedia, alamat dan pernyataan media sosial/email belum dipublikasikan.
- Di layar kecil navigasi utama dibuka/tutup dengan tombol menu.

## 2. Sitemap admin

```mermaid
flowchart TD
    Login["/admin/login"]
    Gate{"Token valid dan role"}
    Admin["/admin — Panel"]
    Dashboard["Ringkasan"]
    Posts["/admin/posts — Tulisan"]
    Announcements["/admin/announcements — Pengumuman"]
    Gallery["/admin/gallery — Galeri"]
    Profile["/admin/profile — Profil pesantren"]
    Teachers["Tab Asatidz"]
    Programs["Tab Program"]
    Testimonials["Tab Testimoni"]
    FAQs["Tab FAQ"]
    PSB["/admin/psb — Penerimaan santri"]
    Waves["Tab Gelombang"]
    Registrations["Tab Pendaftar, status, dokumen, CSV"]
    Settings["/admin/settings — Pengaturan situs"]
    Users["/admin/users — Pengguna"]
    Audit["/admin/audit-logs — Log audit"]
    Denied["Tidak memiliki role"]

    Login --> Gate
    Gate -->|Semua role| Admin
    Admin --> Dashboard
    Admin -->|super_admin, admin_media| Posts
    Admin -->|super_admin, admin_media| Announcements
    Admin -->|super_admin, admin_media| Gallery
    Admin -->|super_admin, admin_media| Profile
    Profile --> Teachers
    Profile --> Programs
    Profile --> Testimonials
    Profile --> FAQs
    Admin -->|super_admin, admin_psb| PSB
    PSB --> Waves
    PSB --> Registrations
    Admin -->|super_admin| Settings
    Admin -->|super_admin| Users
    Admin -->|super_admin| Audit
    Gate -->|role tidak cocok| Denied
```

Semua role yang terautentikasi dapat membuka Dashboard. Menu yang terlihat disaring per role, dan route serta endpoint backend tetap melakukan pemeriksaan role.

### Sidebar / menu admin

1. Ringkasan
2. Tulisan
3. Pengumuman
4. Galeri
5. Profil pesantren: tab Asatidz, Program, Testimoni, FAQ
6. Penerimaan santri: pendaftar dan gelombang
7. Pengaturan situs
8. Pengguna
9. Log audit
10. Keluar dari panel

Menu desktop berada di sidebar kiri; pada layar kecil menu berada pada dropdown.

## 3. Hierarki konten dan taksonomi

```text
Informasi publik
├── Beranda
│   ├── Pengumuman (rentang tanggal)
│   ├── Tulisan (berita | kajian | artikel)
│   ├── Program pendidikan
│   ├── Pengajar
│   ├── Testimoni
│   └── Kontak (whatsapp_psb | whatsapp_humas)
├── Profil pesantren
│   ├── Pengajar terbit
│   └── FAQ terbit
├── Program
│   ├── Slug, deskripsi, gambar
│   ├── Kurikulum
│   └── Jadwal harian (JSON)
├── Tulisan
│   ├── Status (draft | published | archived)
│   └── Jenis (berita | kajian | artikel)
├── Galeri
│   ├── Foto | video
│   └── Kategori, alt text, urutan
└── PSB
    ├── Gelombang (draft | open | closed; tanggal)
    └── Pendaftaran
        ├── Identitas calon santri
        ├── Wali dan alamat
        ├── Dokumen foto | KK | akta
        └── Status submitted | reviewing | accepted | rejected | withdrawn

Data pendukung/admin
├── Pengumuman (terbit/tidak, tanggal mulai/akhir)
├── Asatidz (nama, peran, biografi, foto, urutan, publikasi)
├── Testimoni (nama, relasi, kutipan, foto, urutan, publikasi)
├── FAQ (kategori, urutan, publikasi)
├── Pengaturan situs (key/value)
├── Pengguna (role, status aktif)
└── Audit log
```

## 4. Alur pengguna

### Pengunjung / calon santri

```mermaid
flowchart LR
    Visit["Buka situs"] --> Explore["Jelajah profil, program, tulisan, galeri"]
    Explore --> PSB["Buka halaman PSB"]
    PSB --> Wave{"Ada gelombang aktif?"}
    Wave -->|Tidak| Info["Lihat info / kontak bila tersedia"]
    Wave -->|Ya| Form["Isi identitas, data wali, alamat"]
    Form --> Docs["Pilih foto, KK, akta"]
    Docs --> Submit["Kirim multipart ke API"]
    Submit --> Result{"Valid, gelombang aktif, storage tersedia?"}
    Result -->|Ya| Receipt["Tampilkan nomor dan ringkasan bukti"]
    Receipt --> Contact["Opsional: konfirmasi WhatsApp"]
    Result -->|Tidak| Error["Tampilkan error; perbaiki atau coba lagi"]
```

### Admin

```mermaid
flowchart LR
    Login["Login"] --> Token["Token disimpan di browser"]
    Token --> Role{"Role"}
    Role -->|Media| Content["Kelola konten"]
    Role -->|PSB| Psb["Kelola gelombang dan pendaftar"]
    Role -->|Super Admin| Full["Kelola semua, pengguna, pengaturan, audit"]
    Psb --> Review["Filter dan tinjau pendaftar"]
    Review --> Status["Ubah status / catatan"]
    Review --> CSV["Ekspor CSV"]
    Content --> Publish["Publikasikan konten"]
    Full --> Audit["Tinjau log audit"]
```

## 5. Catatan konsistensi implementasi

- FAQ dikelola pada tab Profil pesantren di panel admin, diambil melalui `GET /faqs`, dan ditampilkan pada bagian FAQ di `/profil`; skemanya sudah ada di migrasi awal.
- Bukti pendaftaran berdasarkan state dan `sessionStorage`; URL bukti tidak melakukan fetch berdasarkan nomor pendaftaran.
- Halaman profil menyebut sejarah/fasilitas/visi-misi tetapi beberapa bagian secara eksplisit menampilkan placeholder.
- Media dan dokumen PSB bergantung pada binding R2 yang saat ini dikomentari dalam `api/wrangler.toml`.
- Rute frontend adalah SPA; 404 ditampilkan oleh React Router.

## 6. Dokumen terkait

- [Project Document](./PD.md)
- [PRD](./PRD.md)
- [FRD](./FRD.md)
- [README](../README.md)
