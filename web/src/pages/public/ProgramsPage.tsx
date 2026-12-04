import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  publicMediaUrl,
  usePublicData,
  type PublicProgram,
} from "../../lib/publicApi";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  SectionHeading,
} from "../../components/public/PageState";

function ProgramItem({ program }: { program: PublicProgram }) {
  return (
    <article className="grid gap-5 border-t border-emerald-900/35 py-6 md:grid-cols-[minmax(10rem,0.65fr)_1.35fr_auto] md:items-start md:gap-8">
      <div className="min-w-0">
        {program.image_key ? (
          <img
            alt=""
            className="aspect-[4/3] w-full object-cover"
            height="480"
            loading="lazy"
            src={publicMediaUrl(program.image_key)}
            width="640"
          />
        ) : (
          <div
            aria-hidden="true"
            className="grid aspect-[4/3] place-items-center bg-[#f0f1eb] font-serif text-3xl text-emerald-950"
          >
            3T
          </div>
        )}
      </div>
      <div className="min-w-0">
        <h2 className="font-serif text-2xl text-slate-950">{program.title}</h2>
        <p className="mt-3 text-sm leading-6 text-slate-700">{program.description}</p>
      </div>
      <Link
        className="flex min-h-11 items-center text-sm font-semibold text-emerald-950 underline decoration-emerald-900/40 underline-offset-4 hover:text-emerald-700 active:text-emerald-950"
        to={`/program/${encodeURIComponent(program.slug)}`}
      >
        Baca rincian
      </Link>
    </article>
  );
}

export function ProgramsPage() {
  const { state, reload } = usePublicData<{ data: PublicProgram[] }>("/api/programs");
  useEffect(() => {
    document.title = "Program Pendidikan | Attadris";
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="grid gap-6 border-b border-emerald-950 pb-10 lg:grid-cols-[1fr_0.7fr] lg:items-end">
        <div>
          <p className="text-sm font-semibold text-emerald-950">PENDIDIKAN</p>
          <h1 className="mt-4 font-serif text-4xl leading-tight text-slate-950 sm:text-6xl">
            Program Pesantren
          </h1>
        </div>
        <p className="max-w-xl text-base leading-7 text-slate-700">
          Tahfizh Al-Qur’an menjadi fokus pembelajaran dengan metode 3T:
          Tahsin, Tashih, dan Tahfiz.
        </p>
      </header>
      <section className="mt-10">
        <SectionHeading title="Program yang tersedia" />
        <div className="mt-6">
          {state.status === "loading" && <LoadingState title="program" />}
          {state.status === "error" && (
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
              title="Daftar program belum dapat dimuat"
            />
          )}
          {state.status === "ready" &&
            (state.data.data.length ? (
              state.data.data.map((program) => (
                <ProgramItem key={program.id} program={program} />
              ))
            ) : (
              <EmptyState
                message="Belum ada program yang dipublikasikan oleh pesantren."
                title="Daftar program masih kosong"
              />
            ))}
        </div>
      </section>
    </div>
  );
}
