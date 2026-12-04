import DOMPurify from "dompurify";
import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import {
  formatDate,
  publicMediaUrl,
  usePublicData,
  type PublicPost,
} from "../../lib/publicApi";
import { ErrorState, LoadingState } from "../../components/public/PageState";

function sanitizePostHtml(content: string): string {
  const safeHtml = DOMPurify.sanitize(content, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ["dir", "lang"],
    FORBID_TAGS: ["audio", "embed", "iframe", "object", "video"],
  });
  const container = document.createElement("div");
  container.innerHTML = safeHtml;
  for (const image of container.querySelectorAll("img")) {
    if (!image.hasAttribute("alt")) image.alt = "";
    image.loading = "lazy";
    image.width = 1280;
    image.height = 720;
  }
  return container.innerHTML;
}

export function PostDetailPage() {
  const { slug = "" } = useParams();
  const { state, reload } = usePublicData<{ data: PublicPost }>(
    `/api/posts/${encodeURIComponent(slug)}`,
  );

  useEffect(() => {
    document.title =
      state.status === "ready"
        ? `${state.data.data.title} | Attadris`
        : "Tulisan | Attadris";
  }, [state]);

  if (state.status === "loading") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-8">
        <LoadingState title="tulisan" />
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
                to="/tulisan"
              >
                Kembali ke daftar tulisan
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
          message={notFound ? "Tulisan yang diminta tidak ditemukan." : state.error}
          title={notFound ? "Tulisan tidak ditemukan" : "Tulisan belum dapat dimuat"}
        />
      </div>
    );
  }

  const { data: post } = state.data;
  const sanitizedContent = sanitizePostHtml(post.content ?? "");

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-8 sm:py-16">
      <Link
        className="inline-flex min-h-11 items-center text-sm font-semibold text-emerald-950 underline decoration-emerald-900/40 underline-offset-4 hover:text-emerald-700 active:text-emerald-950"
        to="/tulisan"
      >
        Semua tulisan
      </Link>
      <header className="mt-7 border-b border-emerald-950 pb-8">
        <p className="text-sm font-semibold tracking-[0.12em] text-emerald-950">
          {post.type === "kajian" ? "KAJIAN" : post.type === "artikel" ? "ARTIKEL" : "BERITA"}
        </p>
        <h1 className="mt-4 font-serif text-4xl leading-tight text-slate-950 sm:text-5xl">
          {post.title}
        </h1>
        {post.published_at && (
          <time
            className="mt-4 block text-sm text-slate-700"
            dateTime={post.published_at}
          >
            {formatDate(post.published_at)}
          </time>
        )}
        {post.excerpt && (
          <p className="mt-5 text-lg leading-8 text-slate-700">{post.excerpt}</p>
        )}
      </header>
      {post.cover_image_key && (
        <img
          alt=""
          className="mt-8 aspect-[16/9] w-full object-cover"
          height="720"
          src={publicMediaUrl(post.cover_image_key)}
          width="1280"
        />
      )}
      <div
        className="rich-post mt-8 min-w-0 text-base leading-8 text-slate-800"
        dangerouslySetInnerHTML={{ __html: sanitizedContent }}
      />
    </article>
  );
}
