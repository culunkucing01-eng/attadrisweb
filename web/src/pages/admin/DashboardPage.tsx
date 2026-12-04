import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { adminRequest } from "../../lib/adminApi";
import {
  AdminPageHeading,
  AdminState,
} from "../../components/admin/AdminLayout";
import type { AuthRole } from "../../types/auth";

interface DashboardCounts {
  posts: number;
  psb_registrations: number;
  pending_psb_registrations: number;
  open_psb_waves: number;
  active_users: number;
}

interface QuickAction {
  label: string;
  description: string;
  to: string;
  roles: readonly AuthRole[];
}

const quickActions: QuickAction[] = [
  {
    label: "Tulis artikel",
    description: "Buka editor tulisan dan siapkan draf baru.",
    to: "/admin/posts",
    roles: ["super_admin", "admin_media"],
  },
  {
    label: "Atur galeri",
    description: "Kelola foto, video, dan keterangannya.",
    to: "/admin/gallery",
    roles: ["super_admin", "admin_media"],
  },
  {
    label: "Periksa pendaftar",
    description: "Tinjau data pendaftar yang masuk.",
    to: "/admin/psb",
    roles: ["super_admin", "admin_psb"],
  },
  {
    label: "Buka gelombang PSB",
    description: "Atur tanggal dan status penerimaan santri.",
    to: "/admin/psb?tab=waves",
    roles: ["super_admin", "admin_psb"],
  },
  {
    label: "Kelola profil pesantren",
    description: "Atur asatidz, program, testimoni, dan FAQ.",
    to: "/admin/profile",
    roles: ["super_admin", "admin_media"],
  },
  {
    label: "Atur pengguna",
    description: "Kelola akses staf panel.",
    to: "/admin/users",
    roles: ["super_admin"],
  },
];

export function DashboardPage() {
  const { user } = useAuth();
  const [counts, setCounts] = useState<DashboardCounts | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Ringkasan Admin | Attadris";
    let active = true;
    adminRequest<DashboardCounts>("/dashboard")
      .then((data) => {
        if (active) setCounts(data);
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(
            reason instanceof Error ? reason.message : "Ringkasan tidak dapat dimuat.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats =
    user?.role === "admin_psb"
      ? [
          { label: "Pendaftar", value: counts?.psb_registrations },
          { label: "Perlu ditinjau", value: counts?.pending_psb_registrations },
          { label: "Gelombang dibuka", value: counts?.open_psb_waves },
        ]
      : user?.role === "admin_media"
        ? [{ label: "Tulisan", value: counts?.posts }]
        : [
            { label: "Tulisan", value: counts?.posts },
            { label: "Pendaftar", value: counts?.psb_registrations },
            { label: "Perlu ditinjau", value: counts?.pending_psb_registrations },
            { label: "Gelombang dibuka", value: counts?.open_psb_waves },
          ];

  const actions = quickActions.filter(
    (action) => user && action.roles.includes(user.role),
  );

  return (
    <div>
      <AdminPageHeading
        description={`Selamat datang${user?.name ? `, ${user.name}` : ""}. Ringkasan ini mengikuti data yang tercatat di panel.`}
        title="Ringkasan"
      />

      {loading ? (
        <AdminState
          detail="Mengambil jumlah tulisan dan data penerimaan dari server."
          kind="loading"
          title="Memuat ringkasan"
        />
      ) : error ? (
        <AdminState
          action={
            <button
              className="min-h-11 border border-slate-400 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
              onClick={() => window.location.reload()}
              type="button"
            >
              Muat ulang halaman
            </button>
          }
          detail={error}
          kind="error"
          title="Ringkasan tidak dapat dimuat"
        />
      ) : (
        <section aria-label="Jumlah data" className="mb-9 grid gap-px border border-slate-300 bg-slate-300 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <article className="min-h-32 bg-white p-5 sm:p-6" key={stat.label}>
              <p className="text-sm font-medium text-slate-700">{stat.label}</p>
              <p className="mt-4 font-serif text-4xl font-semibold tracking-tight text-emerald-950">
                {stat.value ?? 0}
              </p>
            </article>
          ))}
        </section>
      )}

      <section aria-labelledby="quick-actions-title">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-[0.12em] text-emerald-900">
              LANGKAH BERIKUTNYA
            </p>
            <h2
              className="mt-1 font-serif text-2xl font-semibold text-slate-950"
              id="quick-actions-title"
            >
              Akses cepat
            </h2>
          </div>
        </div>
        {actions.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {actions.map((action) => (
              <li key={action.to}>
                <Link
                  className="group flex min-h-32 flex-col justify-between border border-slate-300 bg-white p-5 transition-colors hover:border-emerald-900 hover:bg-[#f2f5ef] active:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
                  to={action.to}
                >
                  <span>
                    <span className="block text-lg font-semibold text-slate-950">
                      {action.label}
                    </span>
                    <span className="mt-2 block text-sm leading-5 text-slate-700">
                      {action.description}
                    </span>
                  </span>
                  <span className="mt-4 text-sm font-semibold text-emerald-950 underline decoration-emerald-900/40 underline-offset-4 group-hover:decoration-emerald-950">
                    Buka bagian
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <AdminState
            detail="Tidak ada tindakan cepat untuk role ini."
            kind="empty"
            title="Tidak ada menu yang tersedia"
          />
        )}
      </section>
    </div>
  );
}
