# Project Instructions: Website Pesantren Attadris & Panel Super Admin

## Architecture & Tech Stack
- **Monorepo / Dual Folder Structure**:
  - `/api`: Cloudflare Workers (TypeScript, Hono framework, Cloudflare D1, Cloudflare R2)
  - `/web`: Frontend React + TypeScript + Vite + Tailwind CSS + React Router DOM
- **Database**: Cloudflare D1
  - `database_name`: `attadris`
  - `database_id`: `5703732f-6183-4bfd-96c7-17f9220dd71f`
  - Binding: `DB`
- **Storage**: Cloudflare R2 (`attadris-media`, binding: `MEDIA_BUCKET`)

## Core Technical Rules
1. **Security & Auth**:
   - Password hashing MUST use Web Crypto API (`PBKDF2` + random salt), never pure-JS `bcrypt`.
   - Use `hono/jwt` (HS256) for authentication.
   - Enforce RBAC at backend middleware level with 3 roles: `super_admin`, `admin_media`, `admin_psb`.
   - Log all admin mutations (`CREATE`, `UPDATE`, `DELETE`, `STATUS_CHANGE`, `LOGIN`) to `audit_logs`.
2. **Database (SQLite / D1)**:
   - Use parameterized queries (`db.prepare(...).bind(...)`) exclusively.
   - Use `TEXT` for UUIDs and ISO-8601 timestamps; `INTEGER` (0/1) for booleans.
3. **Frontend & UI/UX**:
   - Mobile-first, clean, authoritative pesantren aesthetic (emerald green `#065f46`, slate/white background, gold/amber subtle accents).
   - Full support for Arabic typography (`Amiri` or `Scheherazade New`) and RTL blocks (`dir="rtl"`) in articles (`posts` type `kajian`) and the admin Rich Text Editor (Tiptap).
   - Compress images client-side to WebP (< 300KB) before uploading to R2.
   - Public endpoints must be read-only; `/admin/*` routes must be wrapped in a Role-based Auth Guard.