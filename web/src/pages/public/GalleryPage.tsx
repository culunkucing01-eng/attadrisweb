import { useEffect, useRef, useState } from "react";
import {
  publicMediaUrl,
  usePublicData,
  type PublicGalleryItem,
} from "../../lib/publicApi";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/public/PageState";

interface GalleryResponse {
  data: PublicGalleryItem[];
  pagination: { page: number; limit: number; total: number };
}

function youtubeEmbedUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    let videoId = "";
    if (host === "youtu.be" || host === "www.youtu.be") {
      videoId = url.pathname.split("/").filter(Boolean)[0] ?? "";
    } else if (
      host === "youtube.com" ||
      host === "www.youtube.com" ||
      host === "youtube-nocookie.com" ||
      host === "www.youtube-nocookie.com"
    ) {
      videoId = url.searchParams.get("v") ?? url.pathname.split("/").filter(Boolean).at(-1) ?? "";
    } else {
      return null;
    }
    if (!/^[\w-]{11}$/.test(videoId)) return null;
    return `https://www.youtube-nocookie.com/embed/${videoId}`;
  } catch {
    return null;
  }
}

function PhotoCard({
  item,
  onOpen,
}: {
  item: PublicGalleryItem;
  onOpen: (item: PublicGalleryItem) => void;
}) {
  return (
    <button
      aria-label={`Buka foto: ${item.title}`}
      className="group min-w-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-700"
      onClick={() => onOpen(item)}
      type="button"
    >
      <img
        alt={item.alt_text || item.title}
        className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] group-active:scale-[0.99]"
        height="480"
        loading="lazy"
        src={publicMediaUrl(item.image_key)}
        width="640"
      />
      <span className="mt-2 block font-medium text-slate-950">{item.title}</span>
      {item.description && (
        <span className="mt-1 block text-sm leading-6 text-slate-700">
          {item.description}
        </span>
      )}
    </button>
  );
}

export function GalleryPage() {
  const [activeTab, setActiveTab] = useState<"photo" | "video">("photo");
  const [selectedPhoto, setSelectedPhoto] = useState<PublicGalleryItem | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { state, reload } = usePublicData<GalleryResponse>("/api/gallery");
  const items = state.status === "ready" ? state.data.data : [];
  const photos = items.filter((item) => item.media_type === "photo");
  const videos = items.filter((item) => item.media_type === "video");

  useEffect(() => {
    document.title = "Galeri | Attadris";
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedPhoto && !dialog.open) dialog.showModal();
    if (!selectedPhoto && dialog.open) dialog.close();
  }, [selectedPhoto]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleCancel = (event: Event) => {
      event.preventDefault();
      setSelectedPhoto(null);
    };
    dialog.addEventListener("cancel", handleCancel);
    return () => dialog.removeEventListener("cancel", handleCancel);
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
      <header className="grid gap-8 border-b border-emerald-950 pb-10 lg:grid-cols-[1fr_0.8fr] lg:items-end">
        <div>
          <p className="text-sm font-semibold text-emerald-950">DOKUMENTASI</p>
          <h1 className="mt-4 font-serif text-4xl leading-tight text-slate-950 sm:text-6xl">
            Galeri Attadris
          </h1>
        </div>
        <p className="max-w-xl text-base leading-7 text-slate-700">
          Foto dan video yang telah diterbitkan oleh pesantren.
        </p>
      </header>

      <div
        aria-label="Jenis galeri"
        className="mt-8 flex gap-2 border-b border-slate-300"
        role="tablist"
      >
        {(["photo", "video"] as const).map((tab) => (
          <button
            aria-controls="gallery-panel"
            aria-selected={activeTab === tab}
            className={`min-h-12 border-b-2 px-4 text-sm font-semibold transition-colors hover:text-emerald-900 active:text-emerald-950 ${
              activeTab === tab
                ? "border-amber-700 text-emerald-950"
                : "border-transparent text-slate-700"
            }`}
            id={`gallery-tab-${tab}`}
            key={tab}
            onClick={() => setActiveTab(tab)}
            role="tab"
            type="button"
          >
            {tab === "photo" ? "Foto" : "Video"}
          </button>
        ))}
      </div>

      <section
        aria-labelledby={`gallery-tab-${activeTab}`}
        className="py-8"
        id="gallery-panel"
        role="tabpanel"
        tabIndex={0}
      >
        {state.status === "loading" && <LoadingState title="galeri" />}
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
            title="Galeri belum dapat dimuat"
          />
        )}
        {state.status === "ready" &&
          (activeTab === "photo" ? (
            photos.length ? (
              <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                {photos.map((item) => (
                  <PhotoCard item={item} key={item.id} onOpen={setSelectedPhoto} />
                ))}
              </div>
            ) : (
              <EmptyState
                message="Foto belum dipublikasikan. Video, jika tersedia, ada di tab Video."
                title="Belum ada foto"
              />
            )
          ) : videos.length ? (
            <div className="grid gap-8 md:grid-cols-2">
              {videos.map((item) => {
                const embedUrl = youtubeEmbedUrl(item.video_url);
                return (
                  <article className="border-t border-slate-400 pt-5" key={item.id}>
                    {embedUrl ? (
                      <iframe
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="aspect-video w-full border-0"
                        height="360"
                        loading="lazy"
                        referrerPolicy="strict-origin-when-cross-origin"
                        src={embedUrl}
                        title={item.title}
                        width="640"
                      />
                    ) : (
                      <div className="grid aspect-video place-items-center border border-slate-300 bg-[#f0f1eb] px-4 text-center text-sm text-slate-700">
                        Tautan video belum tersedia atau tidak dapat digunakan.
                      </div>
                    )}
                    <h2 className="mt-3 font-serif text-xl text-slate-950">
                      {item.title}
                    </h2>
                    {item.description && (
                      <p className="mt-2 text-sm leading-6 text-slate-700">
                        {item.description}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              message="Video belum dipublikasikan. Foto, jika tersedia, ada di tab Foto."
              title="Belum ada video"
            />
          ))}
      </section>

      <dialog
        aria-label={selectedPhoto?.title ?? "Foto"}
        className="m-auto w-[min(56rem,calc(100vw-2rem))] max-w-none border-0 bg-slate-950 p-3 text-white backdrop:bg-slate-950/85 sm:p-5"
        onKeyDown={(event) => {
          if (event.key === "Escape") setSelectedPhoto(null);
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) setSelectedPhoto(null);
        }}
        ref={dialogRef}
      >
        {selectedPhoto && (
          <>
            <div className="flex items-start justify-between gap-4 pb-3">
              <div>
                <h2 className="font-serif text-xl">{selectedPhoto.title}</h2>
                {selectedPhoto.description && (
                  <p className="mt-1 text-sm leading-6 text-slate-200">
                    {selectedPhoto.description}
                  </p>
                )}
              </div>
              <button
                aria-label="Tutup foto"
                className="min-h-11 min-w-11 border border-white/60 px-3 text-sm font-semibold text-white hover:bg-white/10 active:bg-white/20"
                onClick={() => setSelectedPhoto(null)}
                type="button"
              >
                Tutup
              </button>
            </div>
            <img
              alt={selectedPhoto.alt_text || selectedPhoto.title}
              className="max-h-[75dvh] w-full object-contain"
              height="1200"
              src={publicMediaUrl(selectedPhoto.image_key)}
              width="1600"
            />
          </>
        )}
      </dialog>
    </div>
  );
}
