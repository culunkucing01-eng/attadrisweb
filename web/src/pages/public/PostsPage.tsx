import { useEffect, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  formatDate,
  usePublicData,
  type PublicPost,
} from "../../lib/publicApi";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  SectionHeading,
} from "../../components/public/PageState";

type PostFilter = "" | "berita" | "kajian" | "artikel";

interface PostsResponse {
  data: PublicPost[];
  pagination: { page: number; limit: number; total: number };
}

function PostRow({ post }: { post: PublicPost }) {
  return (
    <article className="grid gap-3 border-t border-slate-400 py-6 sm:grid-cols-[8rem_1fr] sm:gap-6">
      <div>
        <p className="text-xs font-bold tracking-[0.12em] text-emerald-900">
          {post.type === "kajian" ? "KAJIAN" : post.type === "artikel" ? "ARTIKEL" : "BERITA"}
        </p>
        {post.published_at && (
          <time className="mt-2 block text-sm text-slate-700" dateTime={post.published_at}>
            {formatDate(post.published_at)}
          </time>
        )}
      </div>
      <div>
        <h2 className="font-serif text-2xl leading-snug text-slate-950">
          <Link
            className="underline decoration-transparent underline-offset-4 transition-colors hover:text-emerald-800 hover:decoration-emerald-800 active:text-emerald-950"
            to={`/tulisan/${encodeURIComponent(post.slug)}`}
          >
            {post.title}
          </Link>
        </h2>
        {post.excerpt && (
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-700">
            {post.excerpt}
          </p>
        )}
      </div>
    </article>
  );
}

export function PostsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchTerm = searchParams.get("q") ?? "";
  const type = (searchParams.get("type") ?? "") as PostFilter;
  const query = new URLSearchParams();
  if (type) query.set("type", type);
  if (searchTerm) query.set("q", searchTerm);
  const endpoint = `/api/posts${query.size ? `?${query.toString()}` : ""}`;
  const { state, reload } = usePublicData<PostsResponse>(endpoint);

  useEffect(() => {
    document.title = "Berita dan Kajian | Attadris";
  }, []);

  function applyFilter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const nextType = String(formData.get("type") ?? "") as PostFilter;
    const nextQuery = String(formData.get("q") ?? "").trim();
    const next = new URLSearchParams();
    if (nextType) next.set("type", nextType);
    if (nextQuery) next.set("q", nextQuery);
    setSearchParams(next);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="grid gap-8 border-b border-emerald-950 pb-10 lg:grid-cols-[1fr_0.8fr] lg:items-end">
        <div>
          <p className="text-sm font-semibold text-emerald-950">CATATAN PESANTREN</p>
          <h1 className="mt-4 font-serif text-4xl leading-tight text-slate-950 sm:text-6xl">
            Berita dan kajian
          </h1>
        </div>
        <p className="max-w-xl text-base leading-7 text-slate-700">
          Tulisan yang diterbitkan oleh Pesantren Attadris.
        </p>
      </header>

      <section className="grid gap-8 py-10 lg:grid-cols-[15rem_1fr] lg:gap-16">
        <form
          className="grid content-start gap-4 border-b border-slate-300 pb-6 lg:border-b-0"
          key={searchParams.toString()}
          onSubmit={applyFilter}
        >
          <SectionHeading title="Cari tulisan" />
          <div>
            <label
              className="mb-2 block text-sm font-semibold text-slate-900"
              htmlFor="post-search"
            >
              Kata kunci
            </label>
            <input
              autoComplete="off"
              className="min-h-12 w-full border border-slate-400 bg-white px-3 text-base text-slate-950 placeholder:text-slate-600 focus-visible:border-emerald-900"
              id="post-search"
              name="q"
              placeholder="Judul atau isi"
              type="search"
              defaultValue={searchTerm}
            />
          </div>
          <div>
            <label
              className="mb-2 block text-sm font-semibold text-slate-900"
              htmlFor="post-type"
            >
              Jenis tulisan
            </label>
            <select
              className="min-h-12 w-full border border-slate-400 bg-white px-3 text-base text-slate-950 focus-visible:border-emerald-900"
              id="post-type"
              name="type"
              defaultValue={type}
            >
              <option value="">Semua jenis</option>
              <option value="berita">Berita</option>
              <option value="kajian">Kajian</option>
              <option value="artikel">Artikel</option>
            </select>
          </div>
          <button
            className="min-h-12 bg-emerald-900 px-4 text-sm font-semibold text-white hover:bg-emerald-800 active:bg-emerald-950"
            type="submit"
          >
            Terapkan filter
          </button>
        </form>

        <div aria-live="polite">
          {state.status === "loading" && <LoadingState title="tulisan" />}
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
              title="Tulisan belum dapat dimuat"
            />
          )}
          {state.status === "ready" &&
            (state.data.data.length ? (
              <>
                <p className="mb-4 text-sm text-slate-700">
                  {state.data.pagination.total} tulisan ditemukan.
                </p>
                {state.data.data.map((post) => (
                  <PostRow key={post.id} post={post} />
                ))}
              </>
            ) : (
              <EmptyState
                message={
                  searchTerm || type
                    ? "Coba kata kunci atau jenis tulisan yang berbeda."
                    : "Berita dan kajian belum dipublikasikan."
                }
                title={
                  searchTerm || type
                    ? "Tidak ada tulisan yang cocok"
                    : "Belum ada tulisan"
                }
              />
            ))}
        </div>
      </section>
    </div>
  );
}
