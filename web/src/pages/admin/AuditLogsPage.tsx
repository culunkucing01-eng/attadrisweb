import { useEffect, useState } from "react";
import {
  AdminButton,
  AdminPageHeading,
  AdminState,
} from "../../components/admin/AdminLayout";
import { adminRequest } from "../../lib/adminApi";
import type { AdminList } from "../../lib/adminApi";

interface AuditRecord {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  actor_name: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata_json: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

function dateLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

export function AuditLogsPage() {
  const [rows, setRows] = useState<AuditRecord[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [entityType, setEntityType] = useState("");
  const [actorId, setActorId] = useState("");
  const [entityTypeInput, setEntityTypeInput] = useState("");
  const [actorIdInput, setActorIdInput] = useState("");
  const [offset, setOffset] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    document.title = "Log Audit | Panel Attadris";
    let active = true;
    const params = new URLSearchParams({ limit: "50", offset: String(offset) });
    if (entityType.trim()) params.set("entity_type", entityType.trim());
    if (actorId.trim()) params.set("actor_id", actorId.trim());
    adminRequest<AdminList<AuditRecord>>(`/audit-logs?${params}`)
      .then((response) => {
        if (active) {
          setRows(response.data);
          setStatus("ready");
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(
            reason instanceof Error ? reason.message : "Log audit tidak dapat dimuat.",
          );
          setStatus("error");
        }
      });
    return () => {
      active = false;
    };
  }, [actorId, entityType, offset, refreshKey]);

  function reload() {
    setStatus("loading");
    setError("");
    setRefreshKey((value) => value + 1);
  }

  return (
    <div>
      <AdminPageHeading
        description="Catatan perubahan yang direkam oleh API. Informasi ini hanya tersedia untuk Super Admin."
        title="Log audit"
      />
      <form
        className="mb-5 grid gap-3 border border-slate-300 bg-white p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          setStatus("loading");
          setEntityType(entityTypeInput);
          setActorId(actorIdInput);
          setOffset(0);
          setRefreshKey((value) => value + 1);
        }}
      >
        <div>
          <label
            className="mb-2 block text-sm font-semibold text-slate-900"
            htmlFor="audit-entity-type"
          >
            Jenis data
          </label>
          <input
            className="min-h-11 w-full border border-slate-400 px-3 text-sm focus-visible:outline-2 focus-visible:outline-emerald-900"
            id="audit-entity-type"
            onChange={(event) => setEntityTypeInput(event.target.value)}
            placeholder="Contoh: posts"
            value={entityTypeInput}
          />
        </div>
        <div>
          <label
            className="mb-2 block text-sm font-semibold text-slate-900"
            htmlFor="audit-actor-id"
          >
            ID pengguna
          </label>
          <input
            className="min-h-11 w-full border border-slate-400 px-3 text-sm focus-visible:outline-2 focus-visible:outline-emerald-900"
            id="audit-actor-id"
            onChange={(event) => setActorIdInput(event.target.value)}
            placeholder="Filter berdasarkan ID pengguna"
            value={actorIdInput}
          />
        </div>
        <AdminButton type="submit">Terapkan filter</AdminButton>
      </form>

      {status === "loading" ? (
        <AdminState
          detail="Mengambil catatan perubahan dari server."
          kind="loading"
          title="Memuat log audit"
        />
      ) : status === "error" ? (
        <AdminState
          action={
            <AdminButton
              onClick={reload}
              variant="secondary"
            >
              Coba muat ulang
            </AdminButton>
          }
          detail={error}
          kind="error"
          title="Log audit tidak dapat dimuat"
        />
      ) : rows.length === 0 ? (
        <AdminState
          detail="Belum ada catatan yang cocok dengan filter ini."
          kind="empty"
          title="Tidak ada catatan audit"
        />
      ) : (
        <section className="border border-slate-300 bg-white">
          <div className="divide-y divide-slate-200 md:hidden">
            {rows.map((row) => (
              <article className="space-y-2 p-4" key={row.id}>
                <p className="font-semibold text-slate-950">
                  {row.action} · {row.entity_type}
                </p>
                <p className="break-all text-sm text-slate-700">
                  {row.actor_name || row.actor_email || "Pengguna tidak diketahui"}
                </p>
                <p className="text-xs text-slate-700">{dateLabel(row.created_at)}</p>
                <details>
                  <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-emerald-950 underline underline-offset-4">
                    Lihat detail
                  </summary>
                  <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words border border-slate-300 bg-stone-50 p-3 text-xs text-slate-800">
                    {row.metadata_json || "Tidak ada metadata."}
                  </pre>
                </details>
              </article>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-stone-100">
                <tr>
                  {["Waktu", "Pengguna", "Tindakan", "Jenis data", "ID data", "Detail"].map(
                    (label) => (
                      <th
                        className="border-b border-slate-300 px-4 py-3 font-semibold"
                        key={label}
                        scope="col"
                      >
                        {label}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr className="border-b border-slate-200 last:border-0" key={row.id}>
                    <td className="whitespace-nowrap px-4 py-3 align-top">
                      {dateLabel(row.created_at)}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <p className="font-medium text-slate-950">
                        {row.actor_name || "Tidak diketahui"}
                      </p>
                      <p className="break-all text-xs text-slate-700">
                        {row.actor_email || row.actor_id || ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top">{row.action}</td>
                    <td className="px-4 py-3 align-top">{row.entity_type}</td>
                    <td className="max-w-48 break-all px-4 py-3 align-top">
                      {row.entity_id || "—"}
                    </td>
                    <td className="max-w-64 px-4 py-3 align-top">
                      <details>
                        <summary className="min-h-11 cursor-pointer py-2 font-semibold text-emerald-950 underline underline-offset-4">
                          Lihat detail
                        </summary>
                        <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words border border-slate-300 bg-stone-50 p-3 text-xs text-slate-800">
                          {row.metadata_json || "Tidak ada metadata."}
                        </pre>
                      </details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-300 px-4 py-3">
            <p className="text-sm text-slate-700">
              Menampilkan {rows.length} catatan mulai nomor {offset + 1}.
            </p>
            <div className="flex gap-2">
              <AdminButton
                disabled={offset === 0}
                onClick={() => {
                  setStatus("loading");
                  setOffset((value) => Math.max(0, value - 50));
                }}
                variant="secondary"
              >
                Sebelumnya
              </AdminButton>
              <AdminButton
                disabled={rows.length < 50}
                onClick={() => {
                  setStatus("loading");
                  setOffset((value) => value + 50);
                }}
                variant="secondary"
              >
                Berikutnya
              </AdminButton>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
