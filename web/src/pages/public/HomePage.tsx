import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  formatDate,
  publicMediaUrl,
  usePublicData,
  type PublicGalleryItem,
  type PublicHomeData,
  type PublicPost,
  type PublicProgram,
  type PublicTestimonial,
} from "../../lib/publicApi";
import {
  CornerAccent,
  IslamicPatternBg,
  SectionDivider,
} from "../../components/public/Ornaments";

type GalleryResponse = { data: PublicGalleryItem[] };
type LayoutContext = { hasOpenWave?: boolean };
type IconName = "book" | "check" | "star" | "pin" | "people";

const highlights: { title: string; detail: string; icon: IconName }[] = [
  { title: "Tahfizh Al-Qur’an", detail: "Fokus pembelajaran", icon: "book" },
  { title: "Tahsin", detail: "Membenahi bacaan", icon: "check" },
  { title: "Tashih", detail: "Memeriksa ketepatan", icon: "star" },
  { title: "Tahfiz", detail: "Menghafal bertahap", icon: "book" },
  { title: "Mazhab Syafi’i", detail: "Landasan pendidikan", icon: "pin" },
];

function LineIcon({
  name,
  className = "size-6",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      viewBox="0 0 24 24"
    >
      {name === "book" && (
        <>
          <path d="M12 7v13m0-13C9.6 5.2 6.6 5 3 6v13c3.6-1 6.6-.8 9 1m0-13c2.4-1.8 5.4-2 9-1v13c-3.6-1-6.6-.8-9 1" />
          <path d="M6.5 9.5c1.2-.2 2.4-.1 3.5.3m-3.5 3c1.2-.2 2.4-.1 3.5.3m7-3.6c1.1-.4 2.3-.5 3.5-.3m-3.5 3.6c1.1-.4 2.3-.5 3.5-.3" />
        </>
      )}
      {name === "check" && (
        <>
          <path d="M12 3 19 6v5c0 4.7-2.9 8-7 10-4.1-2-7-5.3-7-10V6l7-3Z" />
          <path d="m8.5 11.5 2.2 2.2 4.8-4.8" />
        </>
      )}
      {name === "star" && (
        <>
          <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
          <circle cx="12" cy="12" r="2.4" />
        </>
      )}
      {name === "pin" && (
        <>
          <path d="M19 10.2c0 5-7 10.8-7 10.8S5 15.2 5 10.2a7 7 0 1 1 14 0Z" />
          <circle cx="12" cy="10" r="2.3" />
        </>
      )}
      {name === "people" && (
        <>
          <circle cx="9" cy="8" r="3" />
          <path d="M3.5 20v-1.2a5.5 5.5 0 0 1 11 0V20m.3-14.6a3 3 0 0 1 0 5.8m2.2 3.1a5.5 5.5 0 0 1 3.5 5.1V20" />
        </>
      )}
    </svg>
  );
}

function PhotoFrame({
  imageKey,
  alt,
  className,
  fallbackLabel = "Foto belum dipublikasikan",
  priority = false,
  cornerAccent = false,
}: {
  imageKey: string | null | undefined;
  alt: string;
  className: string;
  fallbackLabel?: string;
  priority?: boolean;
  cornerAccent?: boolean;
}) {
  const [failedImageKey, setFailedImageKey] = useState<string | null>(null);
  const src = imageKey ? publicMediaUrl(imageKey) : null;
  const failed = Boolean(imageKey) && failedImageKey === imageKey;

  return (
    <div
      className={`relative isolate overflow-hidden bg-[#EDF3EE] ${className}`}
    >
      <IslamicPatternBg opacity={0.06} />
      {src && !failed ? (
        <img
          alt={alt}
          className="absolute inset-0 z-[1] h-full w-full object-cover"
          decoding="async"
          fetchPriority={priority ? "high" : undefined}
          height="1000"
          loading={priority ? "eager" : "lazy"}
          onError={() => setFailedImageKey(imageKey ?? null)}
          src={src}
          width="1400"
        />
      ) : (
        <div className="relative z-[1] grid h-full min-h-48 place-content-center gap-3 px-6 py-10 text-center text-[#064E3B]">
          <LineIcon className="mx-auto size-8 text-emerald-800/70" name="book" />
          <span className="max-w-56 text-sm font-medium leading-6">
            {fallbackLabel}
          </span>
        </div>
      )}
      {cornerAccent && <CornerAccent />}
    </div>
  );
}

function SectionTitle({
  kicker,
  title,
  description,
  light = false,
}: {
  kicker: string;
  title: string;
  description?: string;
  light?: boolean;
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-bold tracking-[0.16em] text-[#805E00]">
        {kicker}
      </p>
      <h2
        className={`mt-3 font-serif text-3xl leading-tight sm:text-4xl ${
          light ? "text-white" : "text-[#0B3B24]"
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-4 max-w-xl text-sm leading-7 sm:text-base ${
            light ? "text-white/90" : "text-slate-700"
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}

function ArrowLink({
  children,
  to,
  variant = "outline",
}: {
  children: string;
  to: string;
  variant?: "outline" | "solid";
}) {
  return (
    <Link
      className={`inline-flex min-h-11 items-center justify-center gap-2 px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 ${
        variant === "solid"
          ? "bg-[#064E3B] text-white hover:bg-[#0B3B24] active:bg-emerald-950"
          : "border border-emerald-900/50 text-[#064E3B] hover:bg-emerald-50 active:bg-emerald-100"
      }`}
      to={to}
    >
      {children}
    </Link>
  );
}

function ProgramIcon({ title }: { title: string }) {
  const normalizedTitle = title.toLocaleLowerCase("id-ID");
  const icon: IconName = normalizedTitle.includes("tashih")
    ? "check"
    : normalizedTitle.includes("tahsin")
      ? "star"
      : normalizedTitle.includes("tahf")
        ? "book"
        : "people";

  return (
    <span className="inline-grid size-12 place-items-center rounded-full bg-emerald-50 text-[#064E3B] ring-1 ring-emerald-900/15">
      <LineIcon name={icon} />
    </span>
  );
}

function ProgramCard({ program }: { program: PublicProgram }) {
  return (
    <article className="border-t border-emerald-900/20 py-5">
      <ProgramIcon title={program.title} />
      <h3 className="mt-4 font-serif text-xl font-semibold text-[#0B3B24]">
        {program.title}
      </h3>
      <p className="mt-2 text-sm leading-6 text-slate-700">
        {program.description}
      </p>
      <Link
        className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-[#064E3B] underline decoration-emerald-900/35 underline-offset-4 hover:text-[#0B3B24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
        to={`/program/${encodeURIComponent(program.slug)}`}
      >
        Rincian program
      </Link>
    </article>
  );
}

function NewsCard({
  post,
  imageKey,
  label,
  title,
  description,
  to,
}: {
  post?: PublicPost;
  imageKey: string | null;
  label: string;
  title: string;
  description: string | null;
  to: string;
}) {
  return (
    <article className="min-w-0">
      <Link
        className="group block h-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-700"
        to={to}
      >
        <div className="relative">
          <PhotoFrame
            alt={post ? post.title : title}
            className="aspect-[4/3] rounded-sm"
            imageKey={imageKey}
          />
          <span className="absolute -bottom-5 left-5 z-10 grid size-11 place-items-center rounded-full bg-[#064E3B] text-white ring-4 ring-white">
            <LineIcon className="size-5" name={post ? "book" : "pin"} />
          </span>
        </div>
        <div className="pt-8">
          <p className="text-xs font-bold tracking-[0.12em] text-[#805E00]">
            {label}
          </p>
          <h3 className="mt-2 font-serif text-xl leading-snug text-[#0B3B24] group-hover:underline group-hover:decoration-emerald-800 group-hover:underline-offset-4">
            {title}
          </h3>
          {description && (
            <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-700">
              {description}
            </p>
          )}
          {post?.published_at && (
            <time
              className="mt-3 block text-xs text-slate-700"
              dateTime={post.published_at}
            >
              {formatDate(post.published_at)}
            </time>
          )}
        </div>
      </Link>
    </article>
  );
}

function Testimonial({ item }: { item: PublicTestimonial }) {
  return (
    <figure className="border-l-2 border-[#D4AF37] pl-5">
      <blockquote className="font-serif text-xl leading-8 text-white">
        “{item.quote}”
      </blockquote>
      <figcaption className="mt-4 text-sm text-white/90">
        <span className="font-semibold text-amber-200">{item.name}</span>
        <span> · {item.relationship}</span>
      </figcaption>
    </figure>
  );
}

export function HomePage() {
  const { state, reload } = usePublicData<PublicHomeData>("/api/home");
  const { state: galleryState, reload: reloadGallery } =
    usePublicData<GalleryResponse>("/api/gallery");
  const { hasOpenWave = false } = useOutletContext<LayoutContext>();
  const home = state.status === "ready" ? state.data : null;
  const gallery =
    galleryState.status === "ready" ? galleryState.data.data : [];
  const galleryPhotos = gallery.filter((item) => item.media_type === "photo");
  const facilityPhotos = galleryPhotos.filter((item) =>
    item.category?.toLocaleLowerCase("id-ID").includes("fasilitas"),
  );
  const displayedPosts = home?.posts.slice(0, 3) ?? [];
  const contentCards = [
    ...displayedPosts.map((post) => ({
      id: post.id,
      imageKey: post.cover_image_key,
      label:
        post.type === "kajian"
          ? "KAJIAN"
          : post.type === "artikel"
            ? "ARTIKEL"
            : "BERITA",
      title: post.title,
      description: post.excerpt,
      post,
      to: `/tulisan/${encodeURIComponent(post.slug)}`,
    })),
    ...facilityPhotos.slice(0, Math.max(0, 4 - displayedPosts.length)).map((item) => ({
      id: item.id,
      imageKey: item.image_key,
      label: item.category ?? "FASILITAS",
      title: item.title,
      description: item.description,
      post: undefined,
      to: "/galeri",
    })),
  ].slice(0, 4);
  const heroImageKey =
    galleryPhotos[0]?.image_key ??
    home?.programs.find((program) => program.image_key)?.image_key ??
    home?.posts.find((post) => post.cover_image_key)?.cover_image_key ??
    home?.teachers.find((teacher) => teacher.photo_key)?.photo_key ??
    home?.testimonials.find((item) => item.photo_key)?.photo_key ??
    null;
  const programImageKey =
    home?.programs.find((program) => program.image_key)?.image_key ??
    galleryPhotos[1]?.image_key ??
    heroImageKey;

  useEffect(() => {
    document.title = "Attadris | Pesantren Tahfizh Al-Qur’an";
  }, []);

  return (
    <>
      <section className="relative isolate min-h-[620px] overflow-hidden bg-[#0B3B24] text-white sm:min-h-[680px]">
        {heroImageKey ? (
          <PhotoFrame
            alt=""
            className="absolute inset-0"
            imageKey={heroImageKey}
            priority
          />
        ) : (
          <div className="absolute inset-0 bg-[#0B3B24]">
            <IslamicPatternBg opacity={0.06} />
            <p className="absolute bottom-5 right-5 text-xs text-white/85">
              Foto utama belum dipublikasikan
            </p>
          </div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[2] bg-gradient-to-r from-[#0B3B24]/95 via-[#0B3B24]/85 to-[#0B3B24]/55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[2] bg-gradient-to-t from-[#0B3B24]/45 via-transparent to-[#0B3B24]/10"
        />
        <div className="relative z-[3] mx-auto flex min-h-[620px] max-w-7xl items-center px-4 py-16 sm:min-h-[680px] sm:px-8 sm:py-20">
          <div className="max-w-3xl">
            <p className="mb-5 text-xs font-bold tracking-[0.16em] text-amber-200 sm:text-sm">
              DESA BENGKEL · LABUAPI · LOMBOK BARAT
            </p>
            <h1 className="font-serif text-4xl leading-[1.08] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Menghafal Al-Qur’an dengan{" "}
              <span className="text-[#EAB308]">tertib</span> dan bertahap.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-white/95 sm:text-lg sm:leading-8">
              Pesantren Attadris berfokus pada Tahfizh Al-Qur’an melalui
              Tahsin, Tashih, dan Tahfiz.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                className="inline-flex min-h-12 items-center justify-center gap-2 bg-[#D4AF37] px-6 text-sm font-bold text-[#064E3B] transition-colors hover:bg-[#EAB308] active:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                to="/psb"
              >
                {hasOpenWave ? "Daftar PSB" : "Informasi PSB"}
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                className="inline-flex min-h-12 items-center justify-center gap-2 border border-white/80 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10 active:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                to="/profil"
              >
                Jelajahi Pesantren
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-label="Keunggulan pembelajaran"
        className="relative z-10 mx-auto -mt-10 max-w-7xl px-4 sm:-mt-12 sm:px-8"
      >
        <div className="grid overflow-hidden rounded-xl border border-emerald-950/10 bg-white shadow-[0_14px_45px_-24px_rgba(11,59,36,0.42)] sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {highlights.map((item, index) => (
            <div
              className={`flex min-h-24 items-center gap-3 px-4 py-4 ${
                index > 0
                  ? "border-t border-emerald-900/10 sm:border-t-0 md:[&:nth-child(n+4)]:border-t lg:border-l lg:border-t-0"
                  : ""
              }`}
              key={item.title}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-900 ring-1 ring-emerald-900/15">
                <LineIcon className="size-5" name={item.icon} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold leading-5 text-[#0B3B24]">
                  {item.title}
                </span>
                <span className="mt-1 block text-xs leading-5 text-slate-700">
                  {item.detail}
                </span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="relative isolate overflow-hidden">
        <IslamicPatternBg opacity={0.05} />
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-8 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
          <div className="relative">
            <PhotoFrame
              alt="Dokumentasi Pesantren Attadris"
              className="aspect-[4/3] rounded-sm shadow-lg"
              cornerAccent
              imageKey={galleryPhotos[1]?.image_key ?? heroImageKey}
            />
            <span className="absolute -bottom-4 left-4 z-10 bg-white px-4 py-3 text-xs font-semibold tracking-wide text-[#064E3B] shadow-md sm:-bottom-5 sm:left-6">
              DESA BENGKEL · LOMBOK BARAT
            </span>
          </div>
          <div>
            <SectionTitle
              description="Pembelajaran berfokus pada Tahfizh Al-Qur’an melalui tiga tahap: memperbaiki bacaan, memeriksa ketepatan, dan menguatkan hafalan."
              kicker="SAMBUTAN & PROFIL"
              title="Menjaga bacaan, menumbuhkan hafalan."
            />
            <div className="mt-7 grid grid-cols-2 gap-3">
              {[
                { value: "3T", label: "Tahsin · Tashih · Tahfiz" },
                { value: String(home?.programs.length ?? 0), label: "Program ditampilkan" },
                { value: String(home?.teachers.length ?? 0), label: "Profil pengajar" },
                { value: String(home?.posts.length ?? 0), label: "Tulisan dipublikasikan" },
              ].map((stat) => (
                <div
                  className="border-l-2 border-[#D4AF37] bg-white/80 px-4 py-3"
                  key={stat.label}
                >
                  <p className="font-serif text-2xl font-semibold text-[#064E3B]">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-700">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-7">
              <ArrowLink to="/profil" variant="solid">
                Kenali Pesantren →
              </ArrowLink>
            </div>
          </div>
        </div>
      </section>

      <SectionDivider className="px-4 sm:px-8" />

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.2fr_0.8fr] lg:gap-14">
        <div>
          <SectionTitle
            description="Kenali kegiatan belajar yang telah dipublikasikan oleh pesantren."
            kicker="PROGRAM PENDIDIKAN"
            title="Belajar dengan tahapan yang jelas."
          />
          <div className="mt-7 grid gap-x-8 sm:grid-cols-2">
            {state.status === "loading" && (
              <p className="py-4 text-sm text-slate-700" role="status">
                Memuat program pendidikan.
              </p>
            )}
            {state.status === "error" && (
              <div className="py-4" role="alert">
                <p className="text-sm leading-6 text-slate-800">
                  Program belum dapat dimuat: {state.error}
                </p>
                <button
                  className="mt-2 inline-flex min-h-11 items-center font-semibold text-[#064E3B] underline underline-offset-4 hover:text-[#0B3B24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
                  onClick={reload}
                  type="button"
                >
                  Coba lagi
                </button>
              </div>
            )}
            {state.status === "ready" && state.data.programs.length > 0 && (
              <div className="col-span-full grid gap-x-8 sm:grid-cols-2">
                {state.data.programs.slice(0, 4).map((program) => (
                  <ProgramCard key={program.id} program={program} />
                ))}
              </div>
            )}
            {state.status === "ready" && state.data.programs.length === 0 && (
              <p className="col-span-full mt-6 border-l-2 border-emerald-900/30 px-4 py-3 text-sm leading-6 text-slate-700">
                Informasi program belum dipublikasikan. Silakan kembali lagi nanti.
              </p>
            )}
          </div>
          <div className="mt-5">
            <ArrowLink to="/program">Semua program →</ArrowLink>
          </div>
        </div>
        <div className="relative">
          <PhotoFrame
            alt="Program pendidikan Pesantren Attadris"
            className="aspect-[4/5] rounded-sm"
            cornerAccent
            imageKey={programImageKey}
          />
          <div className="absolute inset-x-0 bottom-0 z-10 bg-[#064E3B]/95 px-5 py-5 text-white sm:px-6">
            <p className="text-xs font-bold tracking-[0.12em] text-amber-200">
              TAHFIZH AL-QUR’AN
            </p>
            <p className="mt-2 font-serif text-xl leading-snug">
              Tahsin, Tashih, Tahfiz.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#F7F9F6]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-20">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <SectionTitle
              description="Tulisan dan dokumentasi yang telah dipublikasikan."
              kicker="KABAR & FASILITAS"
              title="Kabar dari Attadris."
            />
            <ArrowLink to="/tulisan">Lihat Selengkapnya →</ArrowLink>
          </div>
          {state.status === "error" && (
            <div className="mt-8" role="alert">
              <p className="text-sm text-slate-800">
                Berita belum dapat dimuat: {state.error}
              </p>
              <button
                className="mt-2 inline-flex min-h-11 items-center font-semibold text-[#064E3B] underline underline-offset-4 hover:text-[#0B3B24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
                onClick={reload}
                type="button"
              >
                Coba lagi
              </button>
            </div>
          )}
          {galleryState.status === "error" && (
            <div className="mt-3" role="alert">
              <p className="text-sm text-slate-800">
                Foto galeri belum dapat dimuat: {galleryState.error}
              </p>
              <button
                className="mt-2 inline-flex min-h-11 items-center font-semibold text-[#064E3B] underline underline-offset-4 hover:text-[#0B3B24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
                onClick={reloadGallery}
                type="button"
              >
                Coba lagi
              </button>
            </div>
          )}
          {state.status === "ready" && galleryState.status === "ready" && (
            contentCards.length > 0 ? (
              <div className="mt-9 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                {contentCards.map((card) => (
                  <NewsCard key={card.id} {...card} />
                ))}
              </div>
            ) : (
              <p className="mt-8 border-t border-emerald-900/20 py-5 text-sm leading-6 text-slate-700">
                Belum ada berita berkover atau foto fasilitas yang dipublikasikan.
              </p>
            )
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-20">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <SectionTitle
            kicker="GALERI"
            title="Suasana pesantren."
          />
          <ArrowLink to="/galeri">Lihat Galeri →</ArrowLink>
        </div>
        {galleryState.status === "loading" && (
          <p className="mt-8 text-sm text-slate-700" role="status">
            Memuat foto galeri.
          </p>
        )}
        {galleryState.status === "error" && (
          <p className="mt-8 text-sm text-slate-700" role="alert">
            Foto galeri belum dapat dimuat.
          </p>
        )}
        {galleryState.status === "ready" && (
          galleryPhotos.length > 0 ? (
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
              {galleryPhotos.slice(0, 5).map((item) => (
                <Link
                  aria-label={`Buka galeri: ${item.title}`}
                  className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-700"
                  key={item.id}
                  to="/galeri"
                >
                  <PhotoFrame
                    alt={item.alt_text || item.title}
                    className="aspect-[4/3] rounded-sm transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transform-none"
                    imageKey={item.image_key}
                  />
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-8 border-t border-emerald-900/20 py-5 text-sm leading-6 text-slate-700">
              Belum ada foto galeri yang dipublikasikan.
            </p>
          )
        )}
      </section>

      {home && home.testimonials.length > 0 && (
        <section className="relative isolate overflow-hidden bg-[#0B3B24]">
          <IslamicPatternBg opacity={0.04} />
          <div className="relative z-10 mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-8 sm:py-16 lg:grid-cols-[0.7fr_1.3fr] lg:items-start">
            <SectionTitle
              description="Kesan yang dibagikan dan dipublikasikan oleh keluarga pesantren."
              kicker="TESTIMONI"
              light
              title="Cerita dari keluarga Attadris."
            />
            <div className="grid gap-8 sm:grid-cols-2">
              {home.testimonials.slice(0, 2).map((item) => (
                <Testimonial item={item} key={item.id} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-20">
        <div className="relative isolate overflow-hidden rounded-xl bg-[#064E3B] px-5 py-8 shadow-lg sm:px-8 sm:py-10 lg:px-12">
          <IslamicPatternBg opacity={0.045} />
          <div className="relative z-10 grid gap-6 lg:grid-cols-[1fr_auto_1fr_auto] lg:items-center lg:gap-8">
            <div>
              <p className="text-xs font-bold tracking-[0.15em] text-amber-200">
                PENERIMAAN SANTRI
              </p>
              <h2 className="mt-3 font-serif text-3xl leading-tight text-[#F2D477] sm:text-4xl">
                {hasOpenWave
                  ? "Pendaftaran Santri Baru Dibuka"
                  : "Informasi Pendaftaran Santri Baru"}
              </h2>
            </div>
            <span
              aria-hidden="true"
              className="hidden h-16 border-l border-white/35 lg:block"
            />
            <p className="max-w-lg text-sm leading-7 text-white/95">
              Lihat informasi gelombang dan persyaratan pendaftaran melalui
              halaman PSB resmi Pesantren Attadris.
            </p>
            <Link
              className="inline-flex min-h-12 items-center justify-center gap-2 bg-[#D4AF37] px-5 text-sm font-bold text-[#064E3B] transition-colors hover:bg-[#EAB308] active:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              to="/psb"
            >
              {hasOpenWave ? "Daftar Sekarang" : "Lihat Informasi"}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
