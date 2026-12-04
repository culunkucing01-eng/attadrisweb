import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  AdminButton,
  AdminFieldLabel,
  AdminPageHeading,
  AdminState,
} from "./AdminLayout";
import {
  adminJson,
  adminRequest,
  publicAdminMediaUrl,
  uploadAdminMedia,
} from "../../lib/adminApi";
import type { AdminList } from "../../lib/adminApi";

type CrudFieldType =
  | "text"
  | "email"
  | "password"
  | "url"
  | "textarea"
  | "number"
  | "datetime-local"
  | "select"
  | "checkbox"
  | "file";

export interface CrudField {
  name: string;
  label: string;
  type: CrudFieldType;
  required?: boolean;
  nullable?: boolean;
  omitWhenEmpty?: boolean;
  hint?: string;
  options?: Array<{ value: string; label: string }>;
  accept?: string;
  rows?: number;
  defaultValue?: string | boolean;
}

export interface CrudManagerConfig {
  path: string;
  title: string;
  description: string;
  idField: string;
  titleField: string;
  columns: Array<{ key: string; label: string }>;
  fields: CrudField[];
  singular: string;
}

type CrudRow = Record<string, unknown>;
type FieldValue = string | boolean | File | null;
type FormValues = Record<string, FieldValue>;
type LoadState = "loading" | "ready" | "error";

function isFile(value: FieldValue): value is File {
  return typeof File !== "undefined" && value instanceof File;
}

function localDateTime(value: unknown): string {
  if (typeof value !== "string" || !value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 16);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function initialValues(config: CrudManagerConfig, row?: CrudRow): FormValues {
  const values: FormValues = {};
  for (const field of config.fields) {
    const raw = row?.[field.name];
    if (field.type === "checkbox") {
      values[field.name] =
        raw === true || raw === 1 || raw === "1" || field.defaultValue === true;
    } else if (field.type === "datetime-local") {
      values[field.name] = localDateTime(raw);
    } else if (raw !== null && raw !== undefined) {
      values[field.name] = String(raw);
    } else if (field.defaultValue !== undefined) {
      values[field.name] = field.defaultValue;
    } else {
      values[field.name] = "";
    }
  }
  return values;
}

function rowTitle(row: CrudRow, key: string): string {
  const value = row[key];
  return typeof value === "string" && value.trim()
    ? value
    : "Tanpa judul";
}

function cellText(value: unknown): string {
  if (value === true || value === 1 || value === "1") return "Aktif";
  if (value === false || value === 0 || value === "0") return "Tidak aktif";
  if (typeof value === "string") return value || "—";
  if (typeof value === "number") return String(value);
  return "—";
}

function inputClass(): string {
  return "min-h-11 w-full border border-slate-400 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-600 hover:border-slate-600 active:border-emerald-900 focus-visible:border-emerald-900 focus-visible:outline-2 focus-visible:outline-emerald-900";
}

export function CrudManagerPage({
  config,
  heading = true,
}: {
  config: CrudManagerConfig;
  heading?: boolean;
}) {
  const [rows, setRows] = useState<CrudRow[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [offset, setOffset] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CrudRow | null>(null);
  const [values, setValues] = useState<FormValues>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [rowActionError, setRowActionError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let active = true;
    const separator = config.path.includes("?") ? "&" : "?";
    const pagedPath = `${config.path}${separator}limit=50&offset=${offset}`;
    adminRequest<AdminList<CrudRow>>(pagedPath)
      .then((response) => {
        if (!active) return;
        setRows(response.data);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          error instanceof Error ? error.message : "Data tidak dapat dimuat.",
        );
        setLoadState("error");
      });
    return () => {
      active = false;
    };
  }, [config.path, offset, refreshKey]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialogOpen && !dialog.open) dialog.showModal();
    if (!dialogOpen && dialog.open) dialog.close();
  }, [dialogOpen]);

  const refresh = useCallback(() => {
    setLoadState("loading");
    setLoadError("");
    setRefreshKey((value) => value + 1);
  }, []);

  function changePage(nextOffset: number) {
    setLoadState("loading");
    setLoadError("");
    setOffset(nextOffset);
  }

  function openCreate() {
    setEditing(null);
    setValues(initialValues(config));
    setFormError("");
    setDialogOpen(true);
  }

  function openEdit(row: CrudRow) {
    setEditing(row);
    setValues(initialValues(config, row));
    setFormError("");
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setFormError("");
  }

  function updateField(name: string, value: FieldValue) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const body: Record<string, unknown> = {};
      for (const field of config.fields) {
        const value = values[field.name];
        const required = field.required && !(editing && field.omitWhenEmpty);
        if (field.type === "file") {
          if (isFile(value)) {
            body[field.name] = (await uploadAdminMedia(value)).key;
          } else if (typeof value === "string" && value) {
            body[field.name] = value;
          } else if (required) {
            throw new Error(`${field.label} wajib diisi.`);
          } else if (!field.omitWhenEmpty) {
            body[field.name] = null;
          }
          continue;
        }

        if (field.type === "checkbox") {
          body[field.name] = value === true;
          continue;
        }

        const stringValue = typeof value === "string" ? value.trim() : "";
        if (required && !stringValue) {
          throw new Error(`${field.label} wajib diisi.`);
        }
        if (field.omitWhenEmpty && !stringValue) continue;

        if (field.type === "number") {
          body[field.name] =
            stringValue === "" && field.nullable ? null : Number(stringValue || 0);
        } else if (field.type === "datetime-local") {
          body[field.name] = stringValue
            ? new Date(stringValue).toISOString()
            : null;
        } else {
          body[field.name] =
            stringValue === "" && field.nullable ? null : stringValue;
        }
      }

      const idValue = editing?.[config.idField];
      const path = editing
        ? `${config.path}/${encodeURIComponent(String(idValue))}`
        : config.path;
      await adminRequest(path, adminJson(editing ? "PATCH" : "POST", body));
      closeDialog();
      refresh();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Perubahan tidak dapat disimpan.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteRow(row: CrudRow) {
    const title = rowTitle(row, config.titleField);
    if (!window.confirm(`Hapus ${config.singular.toLowerCase()} "${title}"?`)) {
      return;
    }
    setRowActionError("");
    try {
      await adminRequest(
        `${config.path}/${encodeURIComponent(String(row[config.idField]))}`,
        { method: "DELETE" },
      );
      refresh();
    } catch (error) {
      setRowActionError(
        error instanceof Error ? error.message : "Data tidak dapat dihapus.",
      );
    }
  }

  function renderField(field: CrudField) {
    const value = values[field.name];
    const id = `crud-${field.name}`;
    if (field.type === "checkbox") {
      return (
        <div className="flex min-h-11 items-center gap-3">
          <input
            checked={value === true}
            className="size-5 accent-emerald-900"
            id={id}
            onChange={(event) => updateField(field.name, event.target.checked)}
            type="checkbox"
          />
          <label className="text-sm font-medium text-slate-900" htmlFor={id}>
            {field.label}
          </label>
        </div>
      );
    }
    if (field.type === "file") {
      const existing = typeof value === "string" ? value : "";
      const previewUrl = publicAdminMediaUrl(existing);
      return (
        <div>
          <AdminFieldLabel htmlFor={id} hint={field.hint}>
            {field.label}
          </AdminFieldLabel>
          {previewUrl && (
            <img
              alt={`Pratinjau ${field.label.toLowerCase()}`}
              className="mb-3 h-28 w-44 border border-slate-300 object-cover"
              height="112"
              src={previewUrl}
              width="176"
            />
          )}
          {existing && !previewUrl && (
            <p className="mb-2 break-all text-xs text-slate-700">
              File tersimpan: {existing}
            </p>
          )}
          <input
            accept={field.accept ?? "image/jpeg,image/png,image/webp"}
            className="block min-h-11 w-full border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900 file:mr-3 file:min-h-8 file:border-0 file:bg-emerald-950 file:px-3 file:font-semibold file:text-white hover:file:bg-emerald-900"
            id={id}
            onChange={(event) =>
              updateField(field.name, event.target.files?.[0] ?? existing ?? "")
            }
            type="file"
          />
          {field.hint && (
            <p className="mt-1 text-xs leading-5 text-slate-700">{field.hint}</p>
          )}
        </div>
      );
    }

    return (
      <div>
        <AdminFieldLabel htmlFor={id} hint={field.hint}>
          {field.label}
        </AdminFieldLabel>
        {field.type === "textarea" ? (
          <textarea
            className={`${inputClass()} min-h-28 resize-y`}
            id={id}
            onChange={(event) => updateField(field.name, event.target.value)}
            required={field.required && !(editing && field.omitWhenEmpty)}
            rows={field.rows ?? 4}
            value={typeof value === "string" ? value : ""}
          />
        ) : field.type === "select" ? (
          <select
            className={inputClass()}
            id={id}
            onChange={(event) => updateField(field.name, event.target.value)}
            required={field.required && !(editing && field.omitWhenEmpty)}
            value={typeof value === "string" ? value : ""}
          >
            {!field.required && <option value="">Pilih jika diperlukan</option>}
            {(field.options ?? []).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            autoComplete={field.type === "password" ? "new-password" : undefined}
            className={inputClass()}
            id={id}
            onChange={(event) => updateField(field.name, event.target.value)}
            required={field.required && !(editing && field.omitWhenEmpty)}
            type={field.type}
            value={typeof value === "string" ? value : ""}
          />
        )}
      </div>
    );
  }

  return (
    <div>
      {heading && (
        <AdminPageHeading
          actions={
            <AdminButton onClick={openCreate}>
              Tambah {config.singular.toLowerCase()}
            </AdminButton>
          }
          description={config.description}
          title={config.title}
        />
      )}
      {!heading && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-4">
          <p className="text-sm text-slate-700">{config.description}</p>
          <AdminButton onClick={openCreate}>
            Tambah {config.singular.toLowerCase()}
          </AdminButton>
        </div>
      )}

      {rowActionError && (
        <p
          className="mb-4 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
          role="alert"
        >
          {rowActionError}
        </p>
      )}

      {loadState === "loading" ? (
        <AdminState
          detail={`Memuat daftar ${config.title.toLowerCase()}.`}
          kind="loading"
          title="Memuat data"
        />
      ) : loadState === "error" ? (
        <AdminState
          action={
            <AdminButton onClick={refresh} variant="secondary">
              Coba muat ulang
            </AdminButton>
          }
          detail={loadError}
          kind="error"
          title="Data tidak dapat dimuat"
        />
      ) : rows.length === 0 ? (
        <AdminState
          action={
            <AdminButton onClick={openCreate}>
              Tambah {config.singular.toLowerCase()}
            </AdminButton>
          }
          detail={`Data ${config.title.toLowerCase()} belum ditambahkan.`}
          kind="empty"
          title={`Belum ada ${config.title.toLowerCase()}`}
        />
      ) : (
        <section className="border border-slate-300 bg-white">
          <div className="border-b border-slate-300 px-4 py-3 text-sm text-slate-700 sm:px-5">
            {rows.length} data
          </div>
          <div className="divide-y divide-slate-200 md:hidden">
            {rows.map((row) => (
              <article className="space-y-3 p-4" key={String(row[config.idField])}>
                <h2 className="font-semibold text-slate-950">
                  {rowTitle(row, config.titleField)}
                </h2>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  {config.columns
                    .filter((column) => column.key !== config.titleField)
                    .map((column) => (
                      <div className="min-w-0" key={column.key}>
                        <dt className="text-xs text-slate-700">{column.label}</dt>
                        <dd className="break-words font-medium text-slate-900">
                          {cellText(row[column.key])}
                        </dd>
                      </div>
                    ))}
                </dl>
                <div className="flex flex-wrap gap-2 pt-1">
                  <AdminButton
                    onClick={() => openEdit(row)}
                    variant="secondary"
                  >
                    Ubah
                  </AdminButton>
                  <AdminButton
                    onClick={() => void deleteRow(row)}
                    variant="danger"
                  >
                    Hapus
                  </AdminButton>
                </div>
              </article>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="bg-stone-100 text-slate-800">
                <tr>
                  {config.columns.map((column) => (
                    <th
                      className="border-b border-slate-300 px-4 py-3 font-semibold"
                      key={column.key}
                      scope="col"
                    >
                      {column.label}
                    </th>
                  ))}
                  <th
                    className="border-b border-slate-300 px-4 py-3 font-semibold"
                    scope="col"
                  >
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    className="border-b border-slate-200 last:border-0"
                    key={String(row[config.idField])}
                  >
                    {config.columns.map((column) => (
                      <td
                        className="max-w-[22rem] px-4 py-3 align-top text-slate-800"
                        key={column.key}
                      >
                        <span className="block break-words">
                          {cellText(row[column.key])}
                        </span>
                      </td>
                    ))}
                    <td className="whitespace-nowrap px-4 py-3 align-top">
                      <div className="flex gap-2">
                        <AdminButton
                          onClick={() => openEdit(row)}
                          variant="secondary"
                        >
                          Ubah
                        </AdminButton>
                        <AdminButton
                          onClick={() => void deleteRow(row)}
                          variant="danger"
                        >
                          Hapus
                        </AdminButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-300 px-4 py-3 sm:px-5">
            <p className="text-sm text-slate-700">
              Menampilkan {rows.length} data mulai nomor {offset + 1}.
            </p>
            <div className="flex gap-2">
              <AdminButton
                disabled={offset === 0}
                onClick={() => changePage(Math.max(0, offset - 50))}
                variant="secondary"
              >
                Sebelumnya
              </AdminButton>
              <AdminButton
                disabled={rows.length < 50}
                onClick={() => changePage(offset + 50)}
                variant="secondary"
              >
                Berikutnya
              </AdminButton>
            </div>
          </div>
        </section>
      )}

      <dialog
        aria-labelledby="crud-dialog-title"
        className="m-auto max-h-[min(90dvh,60rem)] w-[min(42rem,calc(100vw-2rem))] border border-slate-400 bg-white p-0 text-slate-900 backdrop:bg-slate-950/55"
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
        onClose={() => setDialogOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") closeDialog();
        }}
        ref={dialogRef}
      >
        <form className="p-5 sm:p-7" onSubmit={handleSubmit}>
          <div className="mb-6 flex items-start justify-between gap-4 border-b border-slate-300 pb-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.12em] text-emerald-900">
                {editing ? "UBAH DATA" : "DATA BARU"}
              </p>
              <h2
                className="mt-1 font-serif text-2xl font-semibold text-slate-950"
                id="crud-dialog-title"
              >
                {editing ? "Ubah" : "Tambah"} {config.singular.toLowerCase()}
              </h2>
            </div>
            <button
              aria-label="Tutup formulir"
              className="min-h-11 min-w-11 border border-slate-400 text-xl leading-none hover:bg-stone-100 active:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
              onClick={closeDialog}
              type="button"
            >
              ×
            </button>
          </div>
          <div className="max-h-[55dvh] space-y-4 overflow-y-auto pr-1">
            {config.fields.map((field) => (
              <div key={field.name}>{renderField(field)}</div>
            ))}
          </div>
          {formError && (
            <p
              className="mt-4 border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900"
              role="alert"
            >
              {formError}
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-slate-300 pt-4">
            <AdminButton onClick={closeDialog} variant="secondary">
              Batal
            </AdminButton>
            <AdminButton disabled={saving} type="submit">
              {saving ? "Menyimpan..." : "Simpan perubahan"}
            </AdminButton>
          </div>
        </form>
      </dialog>
    </div>
  );
}
