import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  SectionHeading,
} from "../../components/public/PageState";
import { usePublicContext } from "../../components/public/publicContext";
import { apiFetch } from "../../lib/api";
import { compressImage } from "../../lib/imageCompressor";
import {
  formatDate,
  usePublicData,
  whatsappHref,
  type RegistrationWave,
} from "../../lib/publicApi";

type DocumentField = "doc_photo" | "doc_kk" | "doc_akta";

interface ReceiptData {
  registrationNo: string;
  applicantName: string;
  waveName: string;
  storageWarning?: boolean;
}

interface RegistrationResponse {
  registration_no: string;
  id: string;
  status: string;
}

const documentFields: Array<{
  key: DocumentField;
  label: string;
}> = [
  { key: "doc_photo", label: "Pas foto" },
  { key: "doc_kk", label: "Kartu Keluarga" },
  { key: "doc_akta", label: "Akta kelahiran" },
];

function isRegistrationResponse(value: unknown): value is RegistrationResponse {
  return (
    value !== null &&
    typeof value === "object" &&
    "registration_no" in value &&
    typeof value.registration_no === "string" &&
    "id" in value &&
    typeof value.id === "string" &&
    "status" in value &&
    typeof value.status === "string"
  );
}

function inputFile(value: File | null): File | null {
  return value && value.size > 0 ? value : null;
}

export function PsbPage() {
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);
  const { state, reload } = usePublicData<{ data: RegistrationWave[] }>(
    "/api/psb/waves",
  );
  const [step, setStep] = useState(0);
  const [waveIdOverride, setWaveIdOverride] = useState<string | null>(null);
  const waveId =
    waveIdOverride ??
    (state.status === "ready" ? state.data.data[0]?.id ?? "" : "");
  const [files, setFiles] = useState<Record<DocumentField, File | null>>({
    doc_photo: null,
    doc_kk: null,
    doc_akta: null,
  });
  const [values, setValues] = useState({
    applicant_name: "",
    applicant_birth_date: "",
    applicant_gender: "",
    guardian_name: "",
    guardian_phone: "",
    address: "",
  });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = "Penerimaan Santri Baru | Attadris";
  }, []);

  function moveToStep(nextStep: number) {
    setError("");
    if (nextStep > step && !formRef.current?.reportValidity()) return;
    setStep(nextStep);
  }

  async function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!formRef.current?.reportValidity()) return;
    if (state.status !== "ready") {
      setError("Daftar gelombang belum dapat diperiksa. Coba muat ulang halaman.");
      return;
    }
    const selectedWave = state.data.data.find((wave) => wave.id === waveId);
    if (!selectedWave) {
      setError("Pilih gelombang pendaftaran yang masih dibuka.");
      return;
    }

    const selectedFiles = documentFields.map(({ key }) => ({
      field: key,
      file: inputFile(files[key]),
    }));
    if (selectedFiles.some((entry) => !entry.file)) {
      setError("Pilih ketiga berkas yang diminta sebelum mengirim pendaftaran.");
      setStep(1);
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.set("wave_id", waveId);
      for (const [key, value] of Object.entries(values)) {
        formData.set(key, value);
      }
      for (const entry of selectedFiles) {
        if (!entry.file) continue;
        const upload = await compressImage(entry.file);
        if (upload.size > 5 * 1024 * 1024) {
          throw new Error(
            `${entry.field}: ukuran berkas setelah diproses masih lebih dari 5 MB.`,
          );
        }
        formData.set(entry.field, upload, upload.name);
      }

      const response = await apiFetch("/api/psb/register", {
        method: "POST",
        body: formData,
      });
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new Error("Server mengirim respons yang tidak dapat dibaca.");
      }
      if (!response.ok) {
        const message =
          payload !== null &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : `Pendaftaran gagal (${response.status}).`;
        throw new Error(message);
      }
      if (!isRegistrationResponse(payload)) {
        throw new Error("Respons pendaftaran dari server tidak valid.");
      }
      const receipt: ReceiptData = {
        registrationNo: payload.registration_no,
        applicantName: values.applicant_name,
        waveName: selectedWave.name,
      };
      let storageWarning = false;
      try {
        window.sessionStorage.setItem(
          `attadris-receipt:${receipt.registrationNo}`,
          JSON.stringify(receipt),
        );
      } catch {
        storageWarning = true;
      }
      navigate(`/psb/bukti/${encodeURIComponent(receipt.registrationNo)}`, {
        state: { ...receipt, storageWarning },
      });
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Pendaftaran belum berhasil. Periksa koneksi lalu coba kembali.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="grid gap-8 border-b border-emerald-950 pb-10 lg:grid-cols-[1fr_0.8fr] lg:items-end">
        <div>
          <p className="text-sm font-semibold text-emerald-950">PENERIMAAN SANTRI BARU</p>
          <h1 className="mt-4 font-serif text-4xl leading-tight text-slate-950 sm:text-6xl">
            Bergabung dengan Pesantren Attadris
          </h1>
        </div>
        <p className="max-w-xl text-base leading-7 text-slate-700">
          Informasi gelombang pendaftaran dan pengisian formulir tersedia di
          halaman ini. Siapkan pas foto, Kartu Keluarga, dan akta kelahiran.
        </p>
      </header>

      <section className="grid gap-8 py-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
        <div>
          <SectionHeading kicker="GELOMBANG" title="Pendaftaran yang dibuka" />
          {state.status === "loading" && (
            <div className="mt-5">
              <LoadingState title="gelombang pendaftaran" />
            </div>
          )}
          {state.status === "error" && (
            <div className="mt-5">
              <ErrorState
                action={
                  <button
                    className="min-h-11 border border-red-900 px-4 text-sm font-semibold hover:bg-red-100 active:bg-red-200"
                    onClick={reload}
                    type="button"
                  >
                    Muat ulang
                  </button>
                }
                message={state.error}
                title="Gelombang belum dapat dimuat"
              />
            </div>
          )}
          {state.status === "ready" &&
            (state.data.data.length ? (
              <ul className="mt-5">
                {state.data.data.map((wave) => (
                  <li
                    className="border-t border-slate-400 py-4"
                    key={wave.id}
                  >
                    <p className="font-semibold text-slate-950">{wave.name}</p>
                    <p className="mt-1 text-sm text-slate-700">
                      Tahun ajaran {wave.academic_year}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-slate-700">
                      {formatDate(wave.registration_starts_at)} sampai{" "}
                      {formatDate(wave.registration_ends_at)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-5">
                <EmptyState
                  message="Belum ada gelombang pendaftaran yang dibuka. Silakan kembali lagi nanti."
                  title="Pendaftaran belum dibuka"
                />
              </div>
            ))}
        </div>

        <section className="border-t border-emerald-950 pt-6">
          <SectionHeading kicker="FORMULIR" title="Pendaftaran santri" />
          {state.status === "ready" && state.data.data.length === 0 && (
            <p className="mt-4 text-sm leading-6 text-slate-700">
              Formulir akan tersedia saat pesantren membuka gelombang pendaftaran.
            </p>
          )}
          {state.status === "ready" && state.data.data.length > 0 && (
            <>
              <ol
                aria-label="Tahap pendaftaran"
                className="mt-6 grid grid-cols-3 border-y border-slate-300 py-3"
              >
                {["Data", "Berkas", "Periksa"].map((label, index) => (
                  <li
                    aria-current={step === index ? "step" : undefined}
                    className={`py-2 text-sm font-semibold ${
                      step === index ? "text-emerald-950" : "text-slate-600"
                    }`}
                    key={label}
                  >
                    <span className="mr-2 font-serif text-amber-800">0{index + 1}</span>
                    {label}
                  </li>
                ))}
              </ol>

              <form
                className="mt-6"
                noValidate
                onSubmit={submitRegistration}
                ref={formRef}
              >
                {step === 0 && (
                  <fieldset className="grid gap-5">
                    <legend className="font-serif text-xl text-slate-950">
                      Data pendaftar dan wali
                    </legend>
                    <div>
                      <label
                        className="mb-2 block text-sm font-semibold text-slate-900"
                        htmlFor="wave-id"
                      >
                        Gelombang
                      </label>
                      <select
                        className="min-h-12 w-full border border-slate-400 bg-white px-3 text-base text-slate-950"
                        id="wave-id"
                        onChange={(event) => setWaveIdOverride(event.target.value)}
                        required
                        value={waveId}
                      >
                        <option value="">Pilih gelombang</option>
                        {state.data.data.map((wave) => (
                          <option key={wave.id} value={wave.id}>
                            {wave.name} · {wave.academic_year}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        className="mb-2 block text-sm font-semibold text-slate-900"
                        htmlFor="applicant-name"
                      >
                        Nama lengkap calon santri
                      </label>
                      <input
                        autoComplete="name"
                        className="min-h-12 w-full border border-slate-400 bg-white px-3 text-base text-slate-950"
                        id="applicant-name"
                        minLength={2}
                        name="applicant_name"
                        onChange={(event) =>
                          setValues((current) => ({
                            ...current,
                            applicant_name: event.target.value,
                          }))
                        }
                        required
                        value={values.applicant_name}
                      />
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          className="mb-2 block text-sm font-semibold text-slate-900"
                          htmlFor="birth-date"
                        >
                          Tanggal lahir
                        </label>
                        <input
                          className="min-h-12 w-full border border-slate-400 bg-white px-3 text-base text-slate-950"
                          id="birth-date"
                          name="applicant_birth_date"
                            onChange={(event) =>
                              setValues((current) => ({
                                ...current,
                                applicant_birth_date: event.target.value,
                              }))
                            }
                          type="date"
                            value={values.applicant_birth_date}
                        />
                      </div>
                      <div>
                        <label
                          className="mb-2 block text-sm font-semibold text-slate-900"
                          htmlFor="gender"
                        >
                          Jenis kelamin
                        </label>
                        <select
                          className="min-h-12 w-full border border-slate-400 bg-white px-3 text-base text-slate-950"
                          id="gender"
                          name="applicant_gender"
                            onChange={(event) =>
                              setValues((current) => ({
                                ...current,
                                applicant_gender: event.target.value,
                              }))
                            }
                            value={values.applicant_gender}
                        >
                          <option value="">Pilih (opsional)</option>
                          <option value="male">Laki-laki</option>
                          <option value="female">Perempuan</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label
                        className="mb-2 block text-sm font-semibold text-slate-900"
                        htmlFor="guardian-name"
                      >
                        Nama orang tua atau wali
                      </label>
                      <input
                        autoComplete="name"
                        className="min-h-12 w-full border border-slate-400 bg-white px-3 text-base text-slate-950"
                        id="guardian-name"
                        minLength={2}
                        name="guardian_name"
                        onChange={(event) =>
                          setValues((current) => ({
                            ...current,
                            guardian_name: event.target.value,
                          }))
                        }
                        required
                        value={values.guardian_name}
                      />
                    </div>
                    <div>
                      <label
                        className="mb-2 block text-sm font-semibold text-slate-900"
                        htmlFor="guardian-phone"
                      >
                        Nomor telepon orang tua atau wali
                      </label>
                      <input
                        autoComplete="tel"
                        className="min-h-12 w-full border border-slate-400 bg-white px-3 text-base text-slate-950"
                        id="guardian-phone"
                        minLength={6}
                        name="guardian_phone"
                        onChange={(event) =>
                          setValues((current) => ({
                            ...current,
                            guardian_phone: event.target.value,
                          }))
                        }
                        required
                        type="tel"
                        value={values.guardian_phone}
                      />
                    </div>
                    <div>
                      <label
                        className="mb-2 block text-sm font-semibold text-slate-900"
                        htmlFor="address"
                      >
                        Alamat lengkap
                      </label>
                      <textarea
                        className="min-h-28 w-full border border-slate-400 bg-white px-3 py-3 text-base text-slate-950"
                        id="address"
                        minLength={5}
                        name="address"
                        onChange={(event) =>
                          setValues((current) => ({
                            ...current,
                            address: event.target.value,
                          }))
                        }
                        required
                        rows={4}
                        value={values.address}
                      />
                    </div>
                    <button
                      className="min-h-12 justify-self-start bg-emerald-900 px-5 text-sm font-semibold text-white hover:bg-emerald-800 active:bg-emerald-950"
                      onClick={() => moveToStep(1)}
                      type="button"
                    >
                      Lanjut ke berkas
                    </button>
                  </fieldset>
                )}

                {step === 1 && (
                  <fieldset className="grid gap-5">
                    <legend className="font-serif text-xl text-slate-950">
                      Unggah dokumen
                    </legend>
                    <p className="text-sm leading-6 text-slate-700">
                      Format yang diterima: JPEG, PNG, WebP, atau PDF. Setiap
                      berkas maksimal 5 MB. Gambar akan diproses ke WebP sebelum
                      dikirim.
                    </p>
                    {documentFields.map(({ key, label }) => (
                      <div key={key}>
                        <label
                          className="mb-2 block text-sm font-semibold text-slate-900"
                          htmlFor={key}
                        >
                          {label}
                        </label>
                        <input
                          accept="image/jpeg,image/png,image/webp,application/pdf"
                          className="min-h-12 w-full border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900 file:mr-3 file:min-h-8 file:border-0 file:bg-emerald-900 file:px-3 file:font-semibold file:text-white"
                          id={key}
                          onChange={(event) =>
                            setFiles((current) => ({
                              ...current,
                              [key]: event.target.files?.[0] ?? null,
                            }))
                          }
                          required
                          type="file"
                        />
                        {files[key] && (
                          <p className="mt-2 break-all text-sm text-slate-700">
                            Dipilih: {files[key].name}
                          </p>
                        )}
                      </div>
                    ))}
                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        className="min-h-12 border border-emerald-950 px-5 text-sm font-semibold text-emerald-950 hover:bg-emerald-50 active:bg-emerald-100"
                        onClick={() => moveToStep(0)}
                        type="button"
                      >
                        Kembali
                      </button>
                      <button
                        className="min-h-12 bg-emerald-900 px-5 text-sm font-semibold text-white hover:bg-emerald-800 active:bg-emerald-950"
                        onClick={() => moveToStep(2)}
                        type="button"
                      >
                        Periksa data
                      </button>
                    </div>
                  </fieldset>
                )}

                {step === 2 && (
                  <fieldset className="grid gap-5">
                    <legend className="font-serif text-xl text-slate-950">
                      Periksa sebelum mengirim
                    </legend>
                    <p className="text-sm leading-6 text-slate-700">
                      Pastikan data dan dokumen sudah benar. Nomor pendaftaran
                      akan ditampilkan setelah server menerima formulir.
                    </p>
                    <div className="border-y border-slate-300 py-4">
                      <p className="font-semibold text-slate-950">
                        Gelombang:{" "}
                        {state.data.data.find((wave) => wave.id === waveId)?.name}
                      </p>
                      <p className="mt-2 text-sm text-slate-700">
                        Nama calon santri: {values.applicant_name}
                      </p>
                    </div>
                    <ul className="grid gap-2 text-sm text-slate-700">
                      {documentFields.map(({ key, label }) => (
                        <li className="break-all" key={key}>
                          {label}: {files[key]?.name ?? "Belum dipilih"}
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        className="min-h-12 border border-emerald-950 px-5 text-sm font-semibold text-emerald-950 hover:bg-emerald-50 active:bg-emerald-100"
                        onClick={() => moveToStep(1)}
                        type="button"
                      >
                        Kembali ke berkas
                      </button>
                      <button
                        className="min-h-12 bg-emerald-900 px-5 text-sm font-semibold text-white hover:bg-emerald-800 active:bg-emerald-950 disabled:cursor-not-allowed disabled:bg-slate-500"
                        disabled={isSubmitting}
                        type="submit"
                      >
                        {isSubmitting ? "Mengirim pendaftaran..." : "Kirim pendaftaran"}
                      </button>
                    </div>
                  </fieldset>
                )}

                {error && (
                  <p
                    aria-live="assertive"
                    className="mt-5 border-l-2 border-red-800 bg-red-50 px-3 py-3 text-sm leading-6 text-red-950"
                    role="alert"
                  >
                    {error}
                  </p>
                )}
              </form>
            </>
          )}
        </section>
      </section>
    </div>
  );
}

function isReceiptData(value: unknown): value is ReceiptData {
  return (
    value !== null &&
    typeof value === "object" &&
    "registrationNo" in value &&
    typeof value.registrationNo === "string" &&
    "applicantName" in value &&
    typeof value.applicantName === "string" &&
    "waveName" in value &&
    typeof value.waveName === "string"
  );
}

export function PsbReceiptPage() {
  const { registrationNo = "" } = useParams();
  const location = useLocation();
  const locationState: unknown = location.state;
  const { contacts } = usePublicContext();
  const [receipt] = useState<ReceiptData | null>(() => {
    if (isReceiptData(locationState)) return locationState;
    if (!registrationNo) return null;
    try {
      const saved = window.sessionStorage.getItem(
        `attadris-receipt:${registrationNo}`,
      );
      if (!saved) return null;
      const parsed: unknown = JSON.parse(saved);
      return isReceiptData(parsed) ? parsed : null;
    } catch {
      return null;
    }
  });
  const storageWarning =
    isReceiptData(locationState) && locationState.storageWarning === true;

  useEffect(() => {
    document.title = "Bukti Pendaftaran | Attadris";
  }, []);

  if (!receipt || receipt.registrationNo !== registrationNo) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-8">
        <EmptyState
          message="Bukti ini tidak tersimpan di sesi browser saat ini. Jika Anda sudah menerima nomor pendaftaran, catat nomor tersebut dan hubungi pesantren."
          title="Bukti pendaftaran tidak tersedia"
        />
      </div>
    );
  }

  const message = `Assalamu'alaikum, saya ingin mengonfirmasi pendaftaran ${receipt.registrationNo} atas nama ${receipt.applicantName}.`;
  const confirmationLink = whatsappHref(contacts.whatsapp_psb, message);

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-8 sm:py-16">
      <div className="border-y-2 border-emerald-950 py-8">
        <p className="text-sm font-semibold tracking-[0.12em] text-emerald-950">
          BUKTI PENDAFTARAN
        </p>
        <h1 className="mt-4 font-serif text-4xl text-slate-950">
          Formulir telah diterima
        </h1>
        <p className="mt-4 text-base leading-7 text-slate-700">
          Simpan nomor pendaftaran ini untuk keperluan konfirmasi.
        </p>
        {storageWarning && (
          <p className="mt-4 border-l-2 border-amber-700 bg-amber-50 px-3 py-2 text-sm leading-6 text-slate-900">
            Bukti ini tersedia selama halaman tetap terbuka. Simpan nomor
            pendaftaran sebelum meninggalkan halaman.
          </p>
        )}
        <dl className="mt-8 grid gap-5 border-t border-slate-300 pt-5 sm:grid-cols-[12rem_1fr]">
          <dt className="text-sm font-semibold text-slate-700">Nomor pendaftaran</dt>
          <dd className="break-all font-serif text-2xl font-bold text-emerald-950">
            {receipt.registrationNo}
          </dd>
          <dt className="text-sm font-semibold text-slate-700">Nama calon santri</dt>
          <dd className="text-slate-950">{receipt.applicantName}</dd>
          <dt className="text-sm font-semibold text-slate-700">Gelombang</dt>
          <dd className="text-slate-950">{receipt.waveName}</dd>
        </dl>
        <div className="mt-8 flex flex-wrap gap-3">
          {confirmationLink ? (
            <a
              className="flex min-h-12 items-center justify-center bg-emerald-900 px-5 text-sm font-semibold text-white hover:bg-emerald-800 active:bg-emerald-950"
              href={confirmationLink}
              rel="noreferrer"
              target="_blank"
            >
              Konfirmasi ke Admin PSB via WhatsApp
            </a>
          ) : (
            <p className="max-w-lg border border-slate-300 px-4 py-3 text-sm leading-6 text-slate-700">
              Nomor WhatsApp Admin PSB belum dikonfigurasi. Hubungi pesantren
              melalui kontak resmi yang Anda miliki.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
