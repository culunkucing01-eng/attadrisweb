import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AdminButton,
  AdminPageHeading,
  AdminState,
} from "../../components/admin/AdminLayout";
import { CrudManagerPage, type CrudManagerConfig } from "../../components/admin/CrudManagerPage";
import { adminJson, adminRequest } from "../../lib/adminApi";
import { apiFetch } from "../../lib/api";
import type { AdminList } from "../../lib/adminApi";

type RegistrationStatus =
  | "submitted"
  | "reviewing"
  | "accepted"
  | "rejected"
  | "withdrawn";
type DocumentKind = "photo" | "kk" | "akta";

interface PsbWave {
  id: string;
  name: string;
  academic_year: string;
  registration_starts_at: string;
  registration_ends_at: string;
  status: "draft" | "open" | "closed";
}

interface PsbRegistration {
  id: string;
  wave_id: string;
  wave_name: string;
  registration_number: string;
  applicant_name: string;
  applicant_birth_date: string | null;
  applicant_gender: string | null;
  guardian_name: string;
  guardian_phone: string;
  address: string;
  status: RegistrationStatus;
  notes: string | null;
  doc_photo_key: string | null;
  doc_kk_key: string | null;
  doc_akta_key: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

const statusLabels: Record<RegistrationStatus, string> = {
  submitted: "Dikirim",
  reviewing: "Sedang ditinjau",
  accepted: "Diterima",
  rejected: "Ditolak",
  withdrawn: "Dibatalkan",
};

const statusOptions: RegistrationStatus[] = [
  "submitted",
  "reviewing",
  "accepted",
  "rejected",
  "withdrawn",
];

const documentInfo: Record<
  DocumentKind,
  { label: string; key: keyof Pick<PsbRegistration, "doc_photo_key" | "doc_kk_key" | "doc_akta_key"> }
> = {
  photo: { label: "Foto", key: "doc_photo_key" },
  kk: { label: "Kartu Keluarga", key: "doc_kk_key" },
  akta: { label: "Akta kelahiran", key: "doc_akta_key" },
};

const waveConfig: CrudManagerConfig = {
  path: "/psb/waves",
  title: "Gelombang PSB",
  description: "Atur periode pendaftaran yang tersedia bagi calon santri.",
  singular: "gelombang",
  idField: "id",
  titleField: "name",
  columns: [
    { key: "name", label: "Nama gelombang" },
    { key: "academic_year", label: "Tahun ajaran" },
    { key: "registration_starts_at", label: "Mulai" },
    { key: "registration_ends_at", label: "Berakhir" },
    { key: "status", label: "Status" },
  ],
  fields: [
    { name: "name", label: "Nama gelombang", type: "text", required: true },
    { name: "academic_year", label: "Tahun ajaran", type: "text", required: true },
    {
      name: "registration_starts_at",
      label: "Tanggal mulai",
      type: "datetime-local",
      required: true,
    },
    {
      name: "registration_ends_at",
      label: "Tanggal berakhir",
      type: "datetime-local",
      required: true,
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      defaultValue: "draft",
      options: [
        { value: "draft", label: "Draf" },
        { value: "open", label: "Dibuka" },
        { value: "closed", label: "Ditutup" },
      ],
    },
  ],
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date);
}

function whatsappLink(registration: PsbRegistration): string | null {
  const digits = registration.guardian_phone.replace(/\D/g, "");
  const phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  if (phone.length < 8) return null;
  const message =
    `Assalamu'alaikum ${registration.guardian_name}, ` +
    `kami menghubungi terkait pendaftaran ${registration.registration_number} ` +
    `atas nama ${registration.applicant_name}. Silakan balas pesan ini untuk koordinasi.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  const normalized = text.replace(/\r\n|\r|\n/g, "\r\n");
  return `"${normalized.replace(/"/g, '""')}"`;
}

async function downloadRegistrations(
  status: string,
  waveId: string,
  search: string,
): Promise<void> {
  const rows: PsbRegistration[] = [];
  let offset = 0;
  while (true) {
    const params = new URLSearchParams({ limit: "100", offset: String(offset) });
    if (status) params.set("status", status);
    if (waveId) params.set("wave_id", waveId);
    if (search) params.set("q", search);
    const response = await adminRequest<AdminList<PsbRegistration>>(
      `/psb/registrations?${params}`,
    );
    rows.push(...response.data);
    if (response.data.length < 100) break;
    offset += response.data.length;
  }

  const columns: Array<[string, keyof PsbRegistration]> = [
    ["Nomor pendaftaran", "registration_number"],
    ["Gelombang", "wave_name"],
    ["Nama calon santri", "applicant_name"],
    ["Tanggal lahir", "applicant_birth_date"],
    ["Jenis kelamin", "applicant_gender"],
    ["Nama wali", "guardian_name"],
    ["Telepon wali", "guardian_phone"],
    ["Alamat", "address"],
    ["Status", "status"],
    ["Catatan", "notes"],
    ["Tanggal masuk", "created_at"],
  ];
  const csv = [
    columns.map(([label]) => csvCell(label)).join(","),
    ...rows.map((row) =>
      columns.map(([, key]) => csvCell(row[key])).join(","),
    ),
  ].join("\r\n");
  const blob = new Blob([`\uFEFF${csv}`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `pendaftar-psb-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function PsbManagerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") === "waves" ? "waves" : "registrations";
  const [waves, setWaves] = useState<PsbWave[]>([]);
  const [waveLoadState, setWaveLoadState] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [waveError, setWaveError] = useState("");
  const [waveRefreshKey, setWaveRefreshKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [waveFilter, setWaveFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchFilter, setSearchFilter] = useState("");
  const [registrations, setRegistrations] = useState<PsbRegistration[]>([]);
  const [registrationState, setRegistrationState] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [registrationError, setRegistrationError] = useState("");
  const [offset, setOffset] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [nextStatuses, setNextStatuses] = useState<
    Record<string, RegistrationStatus>
  >({});
  const [nextNotes, setNextNotes] = useState<Record<string, string>>({});
  const [savingStatusId, setSavingStatusId] = useState("");
  const [exporting, setExporting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [previewRegistration, setPreviewRegistration] =
    useState<PsbRegistration | null>(null);
  const [previewKind, setPreviewKind] = useState<DocumentKind>("photo");
  const [previewState, setPreviewState] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewType, setPreviewType] = useState("");
  const [previewError, setPreviewError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    document.title = "Penerimaan Santri | Panel Attadris";
    let active = true;
    adminRequest<AdminList<PsbWave>>("/psb/waves?limit=100")
      .then((response) => {
        if (active) {
          setWaves(response.data);
          setWaveLoadState("ready");
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setWaveError(
            reason instanceof Error ? reason.message : "Gelombang tidak dapat dimuat.",
          );
          setWaveLoadState("error");
        }
      });
    return () => {
      active = false;
    };
  }, [waveRefreshKey]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const nextSearch = searchTerm.trim();
      if (nextSearch !== searchFilter) {
        setRegistrationState("loading");
        setSearchFilter(nextSearch);
        setOffset(0);
      }
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [searchFilter, searchTerm]);

  useEffect(() => {
    if (activeTab !== "registrations") return;
    let active = true;
    const params = new URLSearchParams({
      limit: "50",
      offset: String(offset),
    });
    if (statusFilter) params.set("status", statusFilter);
    if (waveFilter) params.set("wave_id", waveFilter);
    if (searchFilter) params.set("q", searchFilter);
    adminRequest<AdminList<PsbRegistration>>(
      `/psb/registrations?${params}`,
    )
      .then((response) => {
        if (active) {
          setRegistrations(response.data);
          setNextStatuses(
            Object.fromEntries(response.data.map((row) => [row.id, row.status])),
          );
          setNextNotes(
            Object.fromEntries(
              response.data.map((row) => [row.id, row.notes ?? ""]),
            ),
          );
          setRegistrationState("ready");
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setRegistrationError(
            reason instanceof Error
              ? reason.message
              : "Data pendaftar tidak dapat dimuat.",
          );
          setRegistrationState("error");
        }
      });
    return () => {
      active = false;
    };
  }, [activeTab, offset, refreshKey, searchFilter, statusFilter, waveFilter]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (previewRegistration && !dialog.open) dialog.showModal();
    if (!previewRegistration && dialog.open) dialog.close();
  }, [previewRegistration]);

  useEffect(() => {
    if (!previewRegistration) return;
    const controller = new AbortController();
    let objectUrl = "";
    apiFetch(
      `/api/admin/psb/registrations/${encodeURIComponent(previewRegistration.id)}/documents/${previewKind}`,
      { signal: controller.signal },
    )
      .then(async (response) => {
        if (!response.ok) {
          let reason = `Dokumen tidak dapat dimuat (${response.status}).`;
          try {
            const payload: unknown = await response.json();
            if (
              payload !== null &&
              typeof payload === "object" &&
              "error" in payload &&
              typeof payload.error === "string"
            ) {
              reason = payload.error;
            }
          } catch {
            // The status code remains available when the response is not JSON.
          }
          throw new Error(reason);
        }
        const blob = await response.blob();
        if (controller.signal.aborted) return;
        if (!blob.type.startsWith("image/") && blob.type !== "application/pdf") {
          throw new Error("Jenis berkas tidak dapat ditampilkan di panel.");
        }
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
        setPreviewType(blob.type);
        setPreviewState("ready");
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setPreviewError(
          reason instanceof Error ? reason.message : "Dokumen tidak dapat dimuat.",
        );
        setPreviewState("error");
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [previewKind, previewRegistration]);

  async function saveRegistrationReview(row: PsbRegistration) {
    const nextStatus = nextStatuses[row.id] ?? row.status;
    const nextNote = nextNotes[row.id] ?? "";
    const statusChanged = nextStatus !== row.status;
    const noteChanged = nextNote !== (row.notes ?? "");
    if (!statusChanged && !noteChanged) return;
    setActionError("");
    setSavingStatusId(row.id);
    try {
      await adminRequest(
        `/psb/registrations/${encodeURIComponent(row.id)}/status`,
        adminJson("PATCH", { status: nextStatus, notes: nextNote }),
      );
      setRegistrationState("loading");
      setRefreshKey((value) => value + 1);
    } catch (reason) {
      setActionError(
        reason instanceof Error ? reason.message : "Status pendaftar tidak dapat diubah.",
      );
    } finally {
      setSavingStatusId("");
    }
  }

  async function exportCsv() {
    setExporting(true);
    setActionError("");
    try {
      await downloadRegistrations(statusFilter, waveFilter, searchFilter);
    } catch (reason) {
      setActionError(
        reason instanceof Error ? reason.message : "File CSV tidak dapat dibuat.",
      );
    } finally {
      setExporting(false);
    }
  }

  function openDocument(row: PsbRegistration, kind: DocumentKind) {
    setPreviewState("loading");
    setPreviewError("");
    setPreviewUrl("");
    setPreviewType("");
    setPreviewKind(kind);
    setPreviewRegistration(row);
  }

  function selectDocument(kind: DocumentKind) {
    setPreviewState("loading");
    setPreviewError("");
    setPreviewUrl("");
    setPreviewType("");
    setPreviewKind(kind);
  }

  const tabClass = (selected: boolean) =>
    `min-h-11 border-b-2 px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 ${
      selected
        ? "border-emerald-950 bg-white text-emerald-950"
        : "border-transparent text-slate-700 hover:border-slate-500 hover:bg-white active:bg-stone-100"
    }`;

  function renderDocuments(row: PsbRegistration) {
    return (
      <div className="flex flex-wrap gap-2">
        {(Object.keys(documentInfo) as DocumentKind[]).map((kind) => {
          const info = documentInfo[kind];
          const available = Boolean(row[info.key]);
          return (
            <AdminButton
              disabled={!available}
              key={kind}
              onClick={() => openDocument(row, kind)}
              title={available ? `Pratinjau ${info.label}` : `${info.label} belum diunggah`}
              variant="secondary"
            >
              {info.label}
            </AdminButton>
          );
        })}
      </div>
    );
  }

  function renderRegistrationActions(
    row: PsbRegistration,
    layout: "mobile" | "desktop",
  ) {
    const href = whatsappLink(row);
    const currentStatus = nextStatuses[row.id] ?? row.status;
    const currentNote = nextNotes[row.id] ?? row.notes ?? "";
    const hasChanges =
      currentStatus !== row.status || currentNote !== (row.notes ?? "");
    const statusId = `psb-status-${layout}-${row.id}`;
    const notesId = `psb-notes-${layout}-${row.id}`;
    return (
      <div className="flex min-w-[15rem] flex-col gap-2">
        <label className="sr-only" htmlFor={statusId}>
          Status untuk {row.registration_number}
        </label>
        <select
          className="min-h-11 border border-slate-400 bg-white px-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-900"
          id={statusId}
          onChange={(event) =>
            setNextStatuses((current) => ({
              ...current,
              [row.id]: event.target.value as RegistrationStatus,
            }))
          }
          value={currentStatus}
        >
          {statusOptions.map((option) => (
            <option key={option} value={option}>
              {statusLabels[option]}
            </option>
          ))}
        </select>
        <div>
          <label
            className="mb-1 block text-xs font-semibold text-slate-800"
            htmlFor={notesId}
          >
            Catatan verifikasi internal
          </label>
          <textarea
            className="min-h-20 w-full border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-900"
            id={notesId}
            onChange={(event) =>
              setNextNotes((current) => ({
                ...current,
                [row.id]: event.target.value,
              }))
            }
            value={currentNote}
          />
          <p className="mt-1 text-xs text-slate-600">
            Catatan ini hanya untuk tim PSB.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AdminButton
            disabled={savingStatusId === row.id || !hasChanges}
            onClick={() => void saveRegistrationReview(row)}
            variant="secondary"
          >
            {savingStatusId === row.id ? "Menyimpan..." : "Simpan perubahan"}
          </AdminButton>
          {href && (
            <a
              className="inline-flex min-h-11 items-center justify-center border border-emerald-900 px-3 text-sm font-semibold text-emerald-950 hover:bg-emerald-50 active:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
              href={href}
              rel="noopener noreferrer"
              target="_blank"
            >
              Hubungi via WA
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeading
        description="Kelola periode penerimaan dan tinjau pendaftar beserta berkasnya."
        title="Penerimaan santri"
      />
      <div aria-label="Bagian penerimaan santri" className="mb-6 flex gap-2 border-b border-slate-300" role="tablist">
        <button
          aria-selected={activeTab === "registrations"}
          className={tabClass(activeTab === "registrations")}
          onClick={() => {
            setRegistrationState("loading");
            setSearchParams({});
          }}
          role="tab"
          type="button"
        >
          Pendaftar
        </button>
        <button
          aria-selected={activeTab === "waves"}
          className={tabClass(activeTab === "waves")}
          onClick={() => setSearchParams({ tab: "waves" })}
          role="tab"
          type="button"
        >
          Gelombang PSB
        </button>
      </div>

      {activeTab === "waves" ? (
        waveLoadState === "error" ? (
          <AdminState
            action={
              <AdminButton
                onClick={() => {
                  setWaveLoadState("loading");
                  setWaveError("");
                  setWaveRefreshKey((value) => value + 1);
                }}
                variant="secondary"
              >
                Coba muat ulang
              </AdminButton>
            }
            detail={waveError}
            kind="error"
            title="Gelombang tidak dapat dimuat"
          />
        ) : (
          <CrudManagerPage config={waveConfig} heading={false} key="waves-manager" />
        )
      ) : (
        <>
          <div className="mb-5 flex flex-col gap-3 border border-slate-300 bg-white p-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  className="mb-2 block text-sm font-semibold text-slate-900"
                  htmlFor="psb-filter-search"
                >
                  Cari pendaftar
                </label>
                <input
                  autoComplete="off"
                  className="min-h-11 w-full border border-slate-400 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-emerald-900"
                  id="psb-filter-search"
                  maxLength={100}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Nomor, nama, atau telepon wali"
                  type="search"
                  value={searchTerm}
                />
              </div>
              <div>
                <label
                  className="mb-2 block text-sm font-semibold text-slate-900"
                  htmlFor="psb-filter-status"
                >
                  Status pendaftaran
                </label>
                <select
                  className="min-h-11 w-full border border-slate-400 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-emerald-900"
                  id="psb-filter-status"
                  onChange={(event) => {
                    setStatusFilter(event.target.value);
                    setRegistrationState("loading");
                    setOffset(0);
                  }}
                  value={statusFilter}
                >
                  <option value="">Semua status</option>
                  {statusOptions.map((option) => (
                    <option key={option} value={option}>
                      {statusLabels[option]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  className="mb-2 block text-sm font-semibold text-slate-900"
                  htmlFor="psb-filter-wave"
                >
                  Gelombang
                </label>
                <select
                  className="min-h-11 w-full border border-slate-400 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-emerald-900"
                  id="psb-filter-wave"
                  onChange={(event) => {
                    setWaveFilter(event.target.value);
                    setRegistrationState("loading");
                    setOffset(0);
                  }}
                  value={waveFilter}
                >
                  <option value="">Semua gelombang</option>
                  {waves.map((wave) => (
                    <option key={wave.id} value={wave.id}>
                      {wave.name} · {wave.academic_year}
                    </option>
                  ))}
                </select>
                {waveLoadState === "error" && (
                  <p className="mt-1 text-xs text-red-900" role="alert">
                    Daftar gelombang tidak dapat dimuat: {waveError}
                  </p>
                )}
              </div>
            </div>
            <AdminButton
              disabled={exporting}
              onClick={() => void exportCsv()}
              variant="secondary"
            >
              {exporting ? "Menyiapkan CSV..." : "Export CSV"}
            </AdminButton>
          </div>

          {actionError && (
            <p
              className="mb-4 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
              role="alert"
            >
              {actionError}
            </p>
          )}

          {registrationState === "loading" ? (
            <AdminState
              detail="Mengambil data pendaftar."
              kind="loading"
              title="Memuat pendaftar"
            />
          ) : registrationState === "error" ? (
            <AdminState
              action={
                <AdminButton
                  onClick={() => {
                    setRegistrationState("loading");
                    setRefreshKey((value) => value + 1);
                  }}
                  variant="secondary"
                >
                  Coba muat ulang
                </AdminButton>
              }
              detail={registrationError}
              kind="error"
              title="Data pendaftar tidak dapat dimuat"
            />
          ) : registrations.length === 0 ? (
            <AdminState
              detail="Belum ada pendaftar yang sesuai dengan filter ini."
              kind="empty"
              title="Tidak ada pendaftar"
            />
          ) : (
            <section className="border border-slate-300 bg-white">
              <div className="divide-y divide-slate-200 lg:hidden">
                {registrations.map((row) => (
                  <article className="space-y-4 p-4" key={row.id}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h2 className="font-semibold text-slate-950">
                          {row.applicant_name}
                        </h2>
                        <p className="mt-1 text-sm text-slate-700">
                          {row.registration_number} · {row.wave_name}
                        </p>
                      </div>
                      <span className="border border-slate-400 px-2 py-1 text-xs font-semibold text-slate-900">
                        {statusLabels[row.status]}
                      </span>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <dt className="text-xs text-slate-700">Wali</dt>
                        <dd className="font-medium text-slate-900">{row.guardian_name}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-700">Telepon</dt>
                        <dd className="break-all font-medium text-slate-900">
                          {row.guardian_phone}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-700">Tanggal masuk</dt>
                        <dd className="font-medium text-slate-900">
                          {formatDate(row.created_at)}
                        </dd>
                      </div>
                    </dl>
                    <div>
                      <p className="mb-2 text-xs font-semibold text-slate-800">Berkas</p>
                      {renderDocuments(row)}
                    </div>
                    {renderRegistrationActions(row, "mobile")}
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[1150px] text-left text-sm">
                  <thead className="bg-stone-100">
                    <tr>
                      {["Pendaftar", "Wali", "Status", "Berkas", "Tindakan"].map(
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
                    {registrations.map((row) => (
                      <tr
                        className="border-b border-slate-200 last:border-0"
                        key={row.id}
                      >
                        <td className="max-w-64 px-4 py-4 align-top">
                          <p className="font-semibold text-slate-950">
                            {row.applicant_name}
                          </p>
                          <p className="mt-1 text-xs text-slate-700">
                            {row.registration_number}
                          </p>
                          <p className="mt-1 text-xs text-slate-700">
                            {row.wave_name} · {formatDate(row.created_at)}
                          </p>
                        </td>
                        <td className="max-w-56 px-4 py-4 align-top">
                          <p className="font-medium text-slate-950">
                            {row.guardian_name}
                          </p>
                          <p className="mt-1 break-all text-xs text-slate-700">
                            {row.guardian_phone}
                          </p>
                        </td>
                        <td className="px-4 py-4 align-top">
                          {statusLabels[row.status]}
                        </td>
                        <td className="max-w-72 px-4 py-4 align-top">
                          {renderDocuments(row)}
                        </td>
                        <td className="px-4 py-4 align-top">
                          {renderRegistrationActions(row, "desktop")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-300 px-4 py-3">
                <p className="text-sm text-slate-700">
                  Menampilkan {registrations.length} pendaftar mulai nomor {offset + 1}.
                </p>
                <div className="flex gap-2">
                  <AdminButton
                    disabled={offset === 0}
                    onClick={() => {
                      setRegistrationState("loading");
                      setOffset((value) => Math.max(0, value - 50));
                    }}
                    variant="secondary"
                  >
                    Sebelumnya
                  </AdminButton>
                  <AdminButton
                    disabled={registrations.length < 50}
                    onClick={() => {
                      setRegistrationState("loading");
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
        </>
      )}

      <dialog
        aria-labelledby="psb-document-title"
        className="m-auto max-h-[92dvh] w-[min(56rem,calc(100vw-1rem))] border border-slate-400 bg-white p-0 text-slate-950 backdrop:bg-slate-950/65"
        onCancel={(event) => {
          event.preventDefault();
          setPreviewRegistration(null);
        }}
        onClose={() => setPreviewRegistration(null)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setPreviewRegistration(null);
        }}
        ref={dialogRef}
      >
        <div className="p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-300 pb-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.12em] text-emerald-900">
                BERKAS PENDAFTAR
              </p>
              <h2
                className="mt-1 font-serif text-2xl font-semibold"
                id="psb-document-title"
              >
                {previewRegistration?.applicant_name ?? "Pratinjau dokumen"}
              </h2>
              <p className="mt-1 text-sm text-slate-700">
                {previewRegistration?.registration_number}
              </p>
            </div>
            <button
              aria-label="Tutup pratinjau dokumen"
              className="min-h-11 min-w-11 border border-slate-400 text-xl hover:bg-stone-100 active:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
              onClick={() => setPreviewRegistration(null)}
              type="button"
            >
              ×
            </button>
          </div>
          <div aria-label="Jenis berkas" className="my-4 flex flex-wrap gap-2" role="tablist">
            {(Object.keys(documentInfo) as DocumentKind[]).map((kind) => {
              const info = documentInfo[kind];
              const available = Boolean(previewRegistration?.[info.key]);
              return (
                <button
                  aria-selected={previewKind === kind}
                  className={tabClass(previewKind === kind)}
                  disabled={!available}
                  key={kind}
                  onClick={() => selectDocument(kind)}
                  role="tab"
                  type="button"
                >
                  {info.label}
                </button>
              );
            })}
          </div>
          <div className="grid min-h-64 place-items-center border border-slate-300 bg-stone-100 p-3 sm:min-h-[28rem]">
            {previewState === "loading" ? (
              <p aria-live="polite" className="text-sm text-slate-800">
                Memuat berkas {documentInfo[previewKind].label.toLowerCase()}...
              </p>
            ) : previewState === "error" ? (
              <p className="text-sm text-red-900" role="alert">
                {previewError}
              </p>
            ) : previewType === "application/pdf" ? (
              <iframe
                className="h-[65dvh] w-full border border-slate-300 bg-white"
                height="720"
                src={previewUrl}
                title={`Pratinjau ${documentInfo[previewKind].label}`}
                width="960"
              />
            ) : (
              <img
                alt={`${documentInfo[previewKind].label} milik ${previewRegistration?.applicant_name ?? "pendaftar"}`}
                className="max-h-[65dvh] max-w-full object-contain"
                height="720"
                src={previewUrl}
                width="960"
              />
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
