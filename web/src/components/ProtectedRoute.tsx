import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import type { AuthRole } from "../types/auth";

interface ProtectedRouteProps {
  allowedRoles: readonly AuthRole[];
  children?: ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  children,
}: ProtectedRouteProps) {
  const { user, logout } = useAuth();
  const location = useLocation();

  if (!user) {
    return (
      <Navigate
        replace
        state={{ from: `${location.pathname}${location.search}` }}
        to="/admin/login"
      />
    );
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <main className="grid min-h-screen place-items-center bg-stone-50 px-6 text-slate-800">
        <section className="w-full max-w-xl border-y border-slate-300 py-12">
          <h1 className="text-2xl font-semibold text-slate-950">
            Akses tidak diizinkan
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Akun Anda tidak memiliki peran yang diperlukan untuk halaman ini.
          </p>
          <button
            className="mt-7 inline-flex min-h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 active:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
            onClick={logout}
            type="button"
          >
            Keluar
          </button>
        </section>
      </main>
    );
  }

  return children ?? <Outlet />;
}
