# Attadris Web

React, TypeScript, Vite, Tailwind CSS, and React Router frontend for the Attadris website and admin panel.

## Development

```sh
npm install
npm run dev
```

By default, Vite proxies `/api/*` to the local Worker at `http://127.0.0.1:8787` and removes the `/api` prefix. Set `VITE_API_URL` to the API base URL to use another Worker. Copy `.env.example` to `.env.local` when setting it locally.

## Checks

```sh
npm run lint
npm run build
```

`src/lib/api.ts` reads the `attadris_access_token` local-storage entry for admin requests. `AuthProvider` restores the displayed user from the JWT claims; the Worker remains authoritative for token validity and role checks. Use `ProtectedRoute` to restrict client routes by role, and keep backend authorization enabled for all protected operations.

`ArabicText` applies the Amiri font, Arabic language metadata, and RTL direction to its content.
