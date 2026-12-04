import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import type { AuthRole } from "../../types/auth";
import type { MouseEventHandler } from "react";

interface AdminNavigationItem {
  label: string;
  to: string;
  roles: readonly AuthRole[];
  end?: boolean;
}

const navigation: AdminNavigationItem[] = [
  { label: "Ringkasan", to: "/admin", roles: ["super_admin", "admin_media", "admin_psb"], end: true },
  { label: "Tulisan", to: "/admin/posts", roles: ["super_admin", "admin_media"] },
  { label: "Pengumuman", to: "/admin/announcements", roles: ["super_admin", "admin_media"] },
  { label: "Galeri", to: "/admin/gallery", roles: ["super_admin", "admin_media"] },
  { label: "Profil pesantren", to: "/admin/profile", roles: ["super_admin", "admin_media"] },
  { label: "Penerimaan santri", to: "/admin/psb", roles: ["super_admin", "admin_psb"] },
  { label: "Pengaturan situs", to: "/admin/settings", roles: ["super_admin"] },
  { label: "Pengguna", to: "/admin/users", roles: ["super_admin"] },
  { label: "Log audit", to: "/admin/audit-logs", roles: ["super_admin"] },
];

const roleLabels: Record<AuthRole, string> = {
  super_admin: "Super Admin",
  admin_media: "Admin Media",
  admin_psb: "Admin PSB",
};

function NavigationLinks({
  onNavigate,
}: {
  onNavigate?: MouseEventHandler<HTMLAnchorElement>;
}) {
  const { user } = useAuth();
  const location = useLocation();
  const visibleItems = navigation.filter((item) => user && item.roles.includes(user.role));

  return (
    <nav aria-label="Navigasi panel">
      <ul className="space-y-1">
        {visibleItems.map((item) => {
          const isCurrent =
            item.end
              ? location.pathname === item.to
              : location.pathname === item.to ||
                location.pathname.startsWith(`${item.to}/`);
          return (
            <li key={item.to}>
              <NavLink
                aria-current={isCurrent ? "page" : undefined}
                className={({ isActive }) =>
                  `flex min-h-11 items-center border-l-2 px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 ${
                    isActive
                      ? "border-amber-600 bg-emerald-900 text-white"
                      : "border-transparent text-emerald-50/85 hover:border-emerald-300 hover:bg-emerald-900/70 hover:text-white active:bg-emerald-800"
                  }`
                }
                end={item.end}
                onClick={onNavigate}
                to={item.to}
              >
                {item.label}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function AdminLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#f5f4ed] text-slate-900">
      <a
        className="sr-only z-50 border border-amber-700 bg-white px-4 py-3 font-semibold text-emerald-950 focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        href="#admin-main"
      >
        Lewati navigasi
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-emerald-950 text-white lg:flex">
        <Link
          className="flex min-h-24 items-center border-b border-white/15 px-7 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-amber-300"
          to="/admin"
        >
          <span>
            <span className="block font-serif text-2xl font-semibold tracking-tight">Attadris</span>
            <span className="mt-1 block text-xs text-emerald-100/75">Panel pengelolaan</span>
          </span>
        </Link>
        <div className="flex-1 overflow-y-auto px-3 py-6">
          <p className="mb-3 px-4 text-xs font-semibold text-emerald-200">
            MENU UTAMA
          </p>
          <NavigationLinks />
        </div>
        <div className="border-t border-white/15 px-5 py-5">
          <p className="truncate text-sm font-semibold">{user?.name}</p>
          {user && (
            <p className="mt-1 text-xs text-emerald-100/75">
              {roleLabels[user.role]}
            </p>
          )}
          <button
            className="mt-4 inline-flex min-h-11 w-full items-center border border-white/30 px-3 text-left text-sm font-medium text-white transition-colors hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
            onClick={logout}
            type="button"
          >
            Keluar dari panel
          </button>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-64">
        <header className="border-b border-slate-300 bg-white px-4 py-4 sm:px-7 lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <Link
              className="font-serif text-xl font-semibold text-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
              to="/admin"
            >
              Attadris
            </Link>
            <details className="relative">
              <summary className="flex min-h-11 cursor-pointer items-center border border-slate-400 px-4 text-sm font-semibold text-slate-900 hover:bg-stone-100 active:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700">
                Menu
              </summary>
              <div className="absolute right-0 z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] border border-slate-300 bg-emerald-950 p-3 text-white shadow-lg">
                <NavigationLinks
                  onNavigate={(event) => {
                    event.currentTarget.closest("details")?.removeAttribute("open");
                  }}
                />
                <div className="mt-3 border-t border-white/20 px-4 pt-3">
                  <p className="truncate text-sm font-semibold">{user?.name}</p>
                  {user && (
                    <p className="mt-1 text-xs text-emerald-100/75">
                      {roleLabels[user.role]}
                    </p>
                  )}
                  <button
                    className="mt-3 min-h-11 w-full border border-white/30 px-3 text-left text-sm font-medium hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                    onClick={logout}
                    type="button"
                  >
                    Keluar dari panel
                  </button>
                </div>
              </div>
            </details>
          </div>
        </header>

        <main
          className="mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-7 sm:py-9 lg:px-10 lg:py-10"
          id="admin-main"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function AdminPageHeading({
  eyebrow = "PANEL ADMIN",
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-5 border-b border-slate-300 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="mb-2 text-xs font-semibold tracking-[0.12em] text-emerald-900">
          {eyebrow}
        </p>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-700">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function AdminState({
  kind,
  title,
  detail,
  action,
}: {
  kind: "loading" | "empty" | "error";
  title: string;
  detail?: string;
  action?: React.ReactNode;
}) {
  const border =
    kind === "error" ? "border-red-300 bg-red-50" : "border-slate-300 bg-white";
  return (
    <section
      aria-live={kind === "loading" ? "polite" : undefined}
      className={`border px-5 py-7 sm:px-7 ${border}`}
      role={kind === "error" ? "alert" : undefined}
    >
      <h2 className="text-base font-semibold text-slate-950">{title}</h2>
      {detail && <p className="mt-2 text-sm leading-6 text-slate-700">{detail}</p>}
      {action && <div className="mt-4">{action}</div>}
    </section>
  );
}

export function AdminButton({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger";
}) {
  const colors = {
    primary: "border-emerald-950 bg-emerald-950 text-white hover:bg-emerald-900 active:bg-emerald-800",
    secondary: "border-slate-400 bg-white text-slate-900 hover:bg-stone-100 active:bg-stone-200",
    danger: "border-red-800 bg-white text-red-900 hover:bg-red-50 active:bg-red-100",
  };
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center border px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 ${colors[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function AdminFieldLabel({
  htmlFor,
  children,
  hint,
}: {
  htmlFor: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <span className="mb-2 block text-sm font-semibold text-slate-900">
      <label htmlFor={htmlFor}>{children}</label>
      {hint && <span className="mt-1 block text-xs font-normal text-slate-700">{hint}</span>}
    </span>
  );
}
