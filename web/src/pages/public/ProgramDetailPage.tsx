import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import {
  publicMediaUrl,
  usePublicData,
  type PublicProgram,
} from "../../lib/publicApi";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/public/PageState";

interface ScheduleItem {
  time: string;
  activity: string;
}

function parseSchedule(value: string | null | undefined): {
  rows: ScheduleItem[];
  invalid: boolean;
} {
  if (!value) return { rows: [], invalid: false };
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return { rows: [], invalid: true };
    const rows = parsed.filter(
      (item): item is ScheduleItem =>
        item !== null &&
        typeof item === "object" &&
        "time" in item &&
        "activity" in item &&
        typeof item.time === "string" &&
        typeof item.activity === "string",
    );
    return { rows, invalid: rows.length !== parsed.length };
  } catch {
    return { rows: [], invalid: true };
  }
}

export function ProgramDetailPage() {
  const { slug = "" } = useParams();
  const { state, reload } = usePublicData<{ data: PublicProgram }>(
    `/api/programs/${encodeURIComponent(slug)}`,
  );

  useEffect(() => {
    document.title =
      state.status === "ready"
        ? `${state.data.data.title} | Attadris`
        : "Rincian Program | Attadris";
  }, [state]);

  if (state.status === "loading") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-8">
        <LoadingState title="rincian program" />
      </div>
    );
  }
  if (state.status === "error") {
    const notFound = state.error.toLowerCase().includes("not found");
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-8">
        <ErrorState
          action={
            notFound ? (
              <Link
                className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
                to="/program"
              >
                Kembali ke daftar program
              </Link>
            ) : (
              <button
                className="min-h-11 border border-red-900 px-4 text-sm font-semibold hover:bg-red-100 active:bg-red-200"
                onClick={reload}
                type="button"
              >
                Muat ulang
              </button>
            )
          }
          message={notFound ? "Program yang diminta tidak ditemukan." : state.error}
          title={notFound ? "Program tidak ditemukan" : "Program belum dapat dimuat"}
        />
      </div>
    );
  }

  const { data: program } = state.data;
  const schedule = parseSchedule(program.daily_schedule_json);

  return (
    <article className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <Link
        className="inline-flex min-h-11 items-center text-sm font-semibold text-emerald-950 underline decoration-emerald-900/40 underline-offset-4 hover:text-emerald-700 active:text-emerald-950"
        to="/program"
      >
        Semua program
      </Link>
      <header className="mt-6 grid gap-8 border-b border-emerald-950 pb-10 lg:grid-cols-[1fr_0.8fr] lg:items-end">
        <div>
          <p className="text-sm font-semibold text-emerald-950">PROGRAM PENDIDIKAN</p>
          <h1 className="mt-4 font-serif text-4xl leading-tight text-slate-950 sm:text-6xl">
            {program.title}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-700">
            {program.description}
          </p>
        </div>
        {program.image_key && (
          <img
            alt=""
            className="aspect-[4/3] w-full object-cover"
            height="600"
            src={publicMediaUrl(program.image_key)}
            width="800"
          />
        )}
      </header>
      <div className="grid gap-12 py-10 md:grid-cols-2 md:gap-16">
        <section>
          <h2 className="font-serif text-2xl text-slate-950">Kurikulum</h2>
          {program.curriculum ? (
            <div className="mt-4 whitespace-pre-line text-base leading-7 text-slate-700">
              {program.curriculum}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                message="Rincian kurikulum belum dipublikasikan."
                title="Kurikulum belum tersedia"
              />
            </div>
          )}
        </section>
        <section>
          <h2 className="font-serif text-2xl text-slate-950">Jadwal harian</h2>
          {schedule.rows.length ? (
            <ol className="mt-4">
              {schedule.rows.map((item, index) => (
                <li
                  className="grid gap-1 border-t border-slate-300 py-3 sm:grid-cols-[7rem_1fr]"
                  key={`${item.time}-${index}`}
                >
                  <span className="font-semibold text-emerald-950">{item.time}</span>
                  <span className="text-slate-800">{item.activity}</span>
                </li>
              ))}
            </ol>
          ) : (
            <div className="mt-4">
              <EmptyState
                message={
                  schedule.invalid
                    ? "Jadwal tersimpan, tetapi belum dapat ditampilkan. Silakan hubungi pengelola pesantren."
                    : "Jadwal harian belum dipublikasikan."
                }
                title="Jadwal belum tersedia"
              />
            </div>
          )}
        </section>
      </div>
    </article>
  );
}
