import { lazy, Suspense, useEffect } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { AdminLayout } from "./components/admin/AdminLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginPage } from "./pages/admin/LoginPage";
import { AnnouncementsManagerPage } from "./pages/admin/AnnouncementsManagerPage";
import { AuditLogsPage } from "./pages/admin/AuditLogsPage";
import { DashboardPage } from "./pages/admin/DashboardPage";
import { GalleryManagerPage } from "./pages/admin/GalleryManagerPage";
import { ProfileManagerPage } from "./pages/admin/ProfileManagerPage";
import { PsbManagerPage } from "./pages/admin/PsbManagerPage";
import { SystemSettingsPage } from "./pages/admin/SystemSettingsPage";
import { UsersManagerPage } from "./pages/admin/UsersManagerPage";
import { GalleryPage } from "./pages/public/GalleryPage";
import { HomePage } from "./pages/public/HomePage";
import { PostDetailPage } from "./pages/public/PostDetailPage";
import { PostsPage } from "./pages/public/PostsPage";
import { ProfilePage } from "./pages/public/ProfilePage";
import { ProgramDetailPage } from "./pages/public/ProgramDetailPage";
import { ProgramsPage } from "./pages/public/ProgramsPage";
import { PsbPage, PsbReceiptPage } from "./pages/public/PsbPage";
import { PublicLayout } from "./components/public/PublicLayout";
import type { AuthRole } from "./types/auth";
import { AdminState } from "./components/admin/AdminLayout";

const ADMIN_ROLES: AuthRole[] = ["super_admin", "admin_media", "admin_psb"];
const CONTENT_ROLES: AuthRole[] = ["super_admin", "admin_media"];
const PSB_ROLES: AuthRole[] = ["super_admin", "admin_psb"];
const SUPER_ADMIN: AuthRole[] = ["super_admin"];
const PostsManagerPage = lazy(() =>
  import("./pages/admin/PostsManagerPage").then((module) => ({
    default: module.PostsManagerPage,
  })),
);

function NotFoundPage() {
  useEffect(() => {
    document.title = "Halaman Tidak Ditemukan | Attadris";
  }, []);

  return (
    <main className="grid min-h-screen place-items-center bg-stone-50 px-6 text-slate-800">
      <section className="w-full max-w-xl border-y border-slate-300 py-12">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">
          Halaman tidak ditemukan
        </h1>
        <Link
          className="mt-6 inline-flex min-h-11 items-center text-sm font-semibold text-emerald-900 underline decoration-emerald-900/40 underline-offset-4 hover:text-emerald-700 active:text-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
          to="/"
        >
          Kembali ke beranda
        </Link>
      </section>
    </main>
  );
}

function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route element={<HomePage />} index />
        <Route element={<ProfilePage />} path="profil" />
        <Route element={<ProgramsPage />} path="program" />
        <Route element={<ProgramDetailPage />} path="program/:slug" />
        <Route element={<PostsPage />} path="tulisan" />
        <Route element={<PostDetailPage />} path="tulisan/:slug" />
        <Route element={<GalleryPage />} path="galeri" />
        <Route element={<PsbPage />} path="psb" />
        <Route element={<PsbReceiptPage />} path="psb/bukti/:registrationNo" />
      </Route>
      <Route element={<LoginPage />} path="/admin/login" />
      <Route element={<ProtectedRoute allowedRoles={ADMIN_ROLES} />}>
        <Route element={<AdminLayout />} path="/admin">
          <Route element={<DashboardPage />} index />
          <Route element={<ProtectedRoute allowedRoles={CONTENT_ROLES} />}>
            <Route
              element={
                <Suspense
                  fallback={
                    <AdminState
                      detail="Menyiapkan editor tulisan."
                      kind="loading"
                      title="Memuat editor"
                    />
                  }
                >
                  <PostsManagerPage />
                </Suspense>
              }
              path="posts"
            />
            <Route element={<AnnouncementsManagerPage />} path="announcements" />
            <Route element={<GalleryManagerPage />} path="gallery" />
            <Route element={<ProfileManagerPage />} path="profile" />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={PSB_ROLES} />}>
            <Route element={<PsbManagerPage />} path="psb" />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={SUPER_ADMIN} />}>
            <Route element={<SystemSettingsPage />} path="settings" />
            <Route element={<UsersManagerPage />} path="users" />
            <Route element={<AuditLogsPage />} path="audit-logs" />
          </Route>
          <Route element={<NotFoundPage />} path="*" />
        </Route>
      </Route>
      <Route element={<NotFoundPage />} path="*" />
    </Routes>
  );
}

export default App;
