import { useEffect } from "react";
import {
  publicMediaUrl,
  usePublicData,
  type PublicFaq,
  type PublicTeacher,
} from "../../lib/publicApi";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  SectionHeading,
} from "../../components/public/PageState";

function TeacherCard({ teacher }: { teacher: PublicTeacher }) {
  return (
    <article className="border-t border-slate-400 py-5">
      {teacher.photo_key ? (
        <img
          alt={teacher.name}
          className="mb-4 aspect-[4/3] w-full object-cover"
          height="480"
          loading="lazy"
          src={publicMediaUrl(teacher.photo_key)}
          width="640"
        />
      ) : (
        <div
          aria-hidden="true"
          className="mb-4 grid aspect-[4/3] place-items-center border border-slate-300 bg-[#f0f1eb] font-serif text-4xl text-emerald-950"
        >
          A
        </div>
      )}
      <h3 className="font-serif text-xl text-slate-950">{teacher.name}</h3>
      {teacher.title && <p className="mt-1 text-sm font-medium">{teacher.title}</p>}
      {teacher.biography && (
        <p className="mt-3 text-sm leading-6 text-slate-700">{teacher.biography}</p>
      )}
    </article>
  );
}

export function ProfilePage() {
  const { state, reload } = usePublicData<{ data: PublicTeacher[] }>("/api/teachers");
  const { state: faqState, reload: reloadFaqs } = usePublicData<{ data: PublicFaq[] }>(
    "/api/faqs",
  );
  useEffect(() => {
    document.title = "Profil Pesantren | Attadris";
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="max-w-4xl border-b border-emerald-950 pb-10">
        <p className="text-sm font-semibold text-emerald-950">
          DESA BENGKEL · KECAMATAN LABUAPI · LOMBOK BARAT
        </p>
        <h1 className="mt-5 font-serif text-4xl leading-tight text-slate-950 sm:text-6xl">
          Profil Pesantren Attadris
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-slate-700">
          Pesantren yang berfokus pada Tahfizh Al-Qur’an dengan metode Tahsin,
          Tashih, dan Tahfiz.
        </p>
      </header>

      <section className="grid gap-8 py-12 sm:py-16 lg:grid-cols-[0.65fr_1.35fr] lg:gap-16">
        <SectionHeading kicker="SEJARAH" title="Perjalanan pesantren" />
        <EmptyState
          message="Riwayat pendirian dan perkembangan Pesantren Attadris belum dipublikasikan."
          title="Sejarah belum tersedia"
        />
      </section>

      <section className="grid gap-8 border-y border-emerald-900/30 py-12 sm:py-16 lg:grid-cols-[0.65fr_1.35fr] lg:gap-16">
        <SectionHeading kicker="VISI DAN MISI" title="Arah pendidikan" />
        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <h3 className="font-serif text-2xl text-slate-950">Visi</h3>
            <p className="mt-3 text-base leading-7 text-slate-700">
              Pendidikan pesantren berlandaskan Mazhab Imam Syafi’i.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-2xl text-slate-950">Misi</h3>
            <p className="mt-3 text-base leading-7 text-slate-700">
              Informasi misi pesantren belum dipublikasikan.
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-8 py-12 sm:py-16 lg:grid-cols-[0.65fr_1.35fr] lg:gap-16">
        <SectionHeading kicker="FASILITAS" title="Lingkungan belajar" />
        <EmptyState
          message="Daftar fasilitas belum dipublikasikan."
          title="Informasi fasilitas belum tersedia"
        />
      </section>

      <section className="border-t border-emerald-900/30 pt-12 sm:pt-16">
        <SectionHeading
          kicker="PENGASUH DAN ASATIDZ"
          title="Para pengajar"
          description="Profil yang ditampilkan berasal dari informasi yang diterbitkan pesantren."
        />
        <div className="mt-8">
          {state.status === "loading" && <LoadingState title="profil pengajar" />}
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
              title="Profil pengajar belum dapat dimuat"
            />
          )}
          {state.status === "ready" &&
            (state.data.data.length ? (
              <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
                {state.data.data.map((teacher) => (
                  <TeacherCard key={teacher.id} teacher={teacher} />
                ))}
              </div>
            ) : (
              <EmptyState
                message="Nama pengasuh dan asatidz belum dipublikasikan."
                title="Profil pengajar belum tersedia"
              />
            ))}
        </div>
      </section>

      <section className="mt-12 border-t border-emerald-900/30 pt-12 sm:mt-16 sm:pt-16">
        <SectionHeading
          kicker="INFORMASI"
          title="Pertanyaan yang sering diajukan"
          description="Jawaban ini dikelola oleh tim pesantren."
        />
        <div className="mt-8">
          {faqState.status === "loading" && <LoadingState title="FAQ" />}
          {faqState.status === "error" && (
            <ErrorState
              action={
                <button
                  className="min-h-11 border border-red-900 px-4 text-sm font-semibold hover:bg-red-100 active:bg-red-200"
                  onClick={reloadFaqs}
                  type="button"
                >
                  Muat ulang
                </button>
              }
              message={faqState.error}
              title="FAQ belum dapat dimuat"
            />
          )}
          {faqState.status === "ready" &&
            (faqState.data.data.length ? (
              <div className="divide-y divide-slate-300 border-y border-slate-400">
                {faqState.data.data.map((faq) => (
                  <details className="group py-4" key={faq.id}>
                    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 [&::-webkit-details-marker]:hidden">
                      <span>
                        {faq.category && (
                          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-emerald-900">
                            {faq.category}
                          </span>
                        )}
                        {faq.question}
                      </span>
                      <span
                        aria-hidden="true"
                        className="shrink-0 text-xl text-emerald-900 transition-transform group-open:rotate-45"
                      >
                        +
                      </span>
                    </summary>
                    <p className="max-w-3xl pb-2 pr-8 pt-3 text-sm leading-6 text-slate-700">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            ) : (
              <EmptyState
                message="Informasi akan ditambahkan oleh tim pesantren."
                title="Belum ada pertanyaan yang dipublikasikan"
              />
            ))}
        </div>
      </section>
    </div>
  );
}
