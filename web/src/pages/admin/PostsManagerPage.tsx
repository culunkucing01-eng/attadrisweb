import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import {
  AdminButton,
  AdminFieldLabel,
  AdminPageHeading,
  AdminState,
} from "../../components/admin/AdminLayout";
import {
  adminJson,
  adminRequest,
  publicAdminMediaUrl,
  uploadAdminMedia,
} from "../../lib/adminApi";
import type { AdminList } from "../../lib/adminApi";

interface PostRecord {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  type: "berita" | "kajian" | "artikel";
  status: "draft" | "published" | "archived";
  cover_image_key: string | null;
  published_at: string | null;
  created_at: string;
}

type TextDirection = "ltr" | "rtl";
type PostStatus = "loading" | "ready" | "error";

function extractDirection(content: string): {
  direction: TextDirection;
  body: string;
} {
  const match = content.match(
    /^\s*<div\s+dir=["'](rtl|ltr)["'][^>]*>([\s\S]*)<\/div>\s*$/i,
  );
  if (!match) return { direction: "ltr", body: content };
  return {
    direction: match[1].toLowerCase() as TextDirection,
    body: match[2],
  };
}

function slugFromTitle(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatDate(value: string | null): string {
  if (!value) return "Belum diterbitkan";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function editorButtonClass(active: boolean): string {
  return `min-h-10 border px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 ${
    active
      ? "border-emerald-950 bg-emerald-950 text-white"
      : "border-slate-400 bg-white text-slate-900 hover:bg-stone-100 active:bg-stone-200"
  }`;
}

export function PostsManagerPage() {
  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [status, setStatus] = useState<PostStatus>("loading");
  const [error, setError] = useState("");
  const [offset, setOffset] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PostRecord | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [excerpt, setExcerpt] = useState("");
  const [type, setType] = useState<PostRecord["type"]>("berita");
  const [postStatus, setPostStatus] = useState<PostRecord["status"]>("draft");
  const [publishedAt, setPublishedAt] = useState("");
  const [coverKey, setCoverKey] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [direction, setDirection] = useState<TextDirection>("ltr");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        "aria-label": "Isi tulisan",
        class:
          "rich-post min-h-64 px-4 py-3 text-base leading-7 text-slate-900",
      },
    },
  });

  useEffect(() => {
    document.title = "Tulisan | Panel Attadris";
    let active = true;
    adminRequest<AdminList<PostRecord>>(
      `/posts?limit=50&offset=${offset}`,
    )
      .then((response) => {
        if (!active) return;
        setPosts(response.data);
        setStatus("ready");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(
          reason instanceof Error ? reason.message : "Tulisan tidak dapat dimuat.",
        );
        setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [offset, refreshKey]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialogOpen && !dialog.open) dialog.showModal();
    if (!dialogOpen && dialog.open) dialog.close();
  }, [dialogOpen]);

  useEffect(() => {
    if (!editor || !dialogOpen) return;
    const { direction: storedDirection, body } = extractDirection(
      editing?.content ?? "",
    );
    const nextDirection = editing ? storedDirection : "ltr";
    editor.commands.setContent(body);
    editor.view.dom.setAttribute("dir", nextDirection);
  }, [dialogOpen, editing, editor]);

  const refresh = useCallback(() => {
    setStatus("loading");
    setError("");
    setRefreshKey((value) => value + 1);
  }, []);

  function changePage(nextOffset: number) {
    setStatus("loading");
    setError("");
    setOffset(nextOffset);
  }

  function resetEditor() {
    setEditing(null);
    setTitle("");
    setSlug("");
    setSlugEdited(false);
    setExcerpt("");
    setType("berita");
    setPostStatus("draft");
    setPublishedAt("");
    setCoverKey("");
    setCoverFile(null);
    setDirection("ltr");
    setFormError("");
  }

  function openCreate() {
    resetEditor();
    setDialogOpen(true);
  }

  function openEdit(post: PostRecord) {
    const extracted = extractDirection(post.content);
    setEditing(post);
    setTitle(post.title);
    setSlug(post.slug);
    setSlugEdited(true);
    setExcerpt(post.excerpt ?? "");
    setType(post.type);
    setPostStatus(post.status);
    setPublishedAt(post.published_at?.slice(0, 16) ?? "");
    setCoverKey(post.cover_image_key ?? "");
    setCoverFile(null);
    setDirection(extracted.direction);
    setFormError("");
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setFormError("");
  }

  function changeDirection(next: TextDirection) {
    setDirection(next);
    editor?.view.dom.setAttribute("dir", next);
    editor
      ?.chain()
      .focus()
      .selectAll()
      .setTextAlign(next === "rtl" ? "right" : "left")
      .run();
  }

  async function savePost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const cleanTitle = title.trim();
      const cleanSlug = slugFromTitle(slug);
      const html = editor?.getHTML() ?? "";
      const text = editor?.getText().trim() ?? "";
      if (!cleanTitle || !cleanSlug) {
        throw new Error("Judul dan slug wajib diisi.");
      }
      if (!text) {
        throw new Error("Isi tulisan belum diisi.");
      }

      let nextCoverKey: string | null = coverKey || null;
      if (coverFile) {
        nextCoverKey = (await uploadAdminMedia(coverFile)).key;
      }
      const payload = {
        slug: cleanSlug,
        title: cleanTitle,
        excerpt: excerpt.trim() || null,
        content: `<div dir="${direction}">${html}</div>`,
        type,
        status: postStatus,
        cover_image_key: nextCoverKey,
        published_at:
          postStatus === "published"
            ? publishedAt
              ? new Date(publishedAt).toISOString()
              : editing?.published_at ?? new Date().toISOString()
            : publishedAt
              ? new Date(publishedAt).toISOString()
              : null,
      };

      const path = editing
        ? `/posts/${encodeURIComponent(editing.id)}`
        : "/posts";
      await adminRequest(path, adminJson(editing ? "PATCH" : "POST", payload));
      closeDialog();
      refresh();
    } catch (reason) {
      setFormError(
        reason instanceof Error ? reason.message : "Tulisan tidak dapat disimpan.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deletePost(post: PostRecord) {
    if (!window.confirm(`Hapus tulisan "${post.title}"?`)) return;
    setError("");
    try {
      await adminRequest(`/posts/${encodeURIComponent(post.id)}`, {
        method: "DELETE",
      });
      refresh();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Tulisan tidak dapat dihapus.",
      );
    }
  }

  const coverPreview = publicAdminMediaUrl(coverKey);

  return (
    <div>
      <AdminPageHeading
        actions={<AdminButton onClick={openCreate}>Tulis artikel</AdminButton>}
        description="Kelola berita, artikel, dan kajian yang tampil di website."
        title="Tulisan"
      />
      {status === "loading" ? (
        <AdminState
          detail="Mengambil daftar tulisan dari server."
          kind="loading"
          title="Memuat tulisan"
        />
      ) : status === "error" ? (
        <AdminState
          action={
            <AdminButton onClick={refresh} variant="secondary">
              Coba muat ulang
            </AdminButton>
          }
          detail={error}
          kind="error"
          title="Tulisan tidak dapat dimuat"
        />
      ) : posts.length === 0 ? (
        <AdminState
          action={<AdminButton onClick={openCreate}>Tulis artikel pertama</AdminButton>}
          detail="Tulisan yang disimpan sebagai draf maupun terbit akan muncul di daftar ini."
          kind="empty"
          title="Belum ada tulisan"
        />
      ) : (
        <section className="border border-slate-300 bg-white">
          <div className="border-b border-slate-300 px-4 py-3 text-sm text-slate-700 sm:px-5">
            {posts.length} tulisan pada halaman ini
          </div>
          <div className="divide-y divide-slate-200 md:hidden">
            {posts.map((post) => (
              <article className="space-y-3 p-4" key={post.id}>
                <div>
                  <h2 className="font-semibold text-slate-950">{post.title}</h2>
                  <p className="mt-1 break-all text-xs text-slate-700">
                    /tulisan/{post.slug}
                  </p>
                </div>
                <p className="text-sm text-slate-700">
                  {post.type} · {post.status} · {formatDate(post.published_at)}
                </p>
                <div className="flex flex-wrap gap-2">
                  <AdminButton onClick={() => openEdit(post)} variant="secondary">
                    Ubah
                  </AdminButton>
                  <AdminButton onClick={() => void deletePost(post)} variant="danger">
                    Hapus
                  </AdminButton>
                </div>
              </article>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-stone-100">
                <tr>
                  {["Judul", "Jenis", "Status", "Diterbitkan", "Aksi"].map((item) => (
                    <th
                      className="border-b border-slate-300 px-4 py-3 font-semibold"
                      key={item}
                      scope="col"
                    >
                      {item}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr className="border-b border-slate-200 last:border-0" key={post.id}>
                    <td className="max-w-sm px-4 py-3 align-top">
                      <p className="font-semibold text-slate-950">{post.title}</p>
                      <p className="mt-1 break-all text-xs text-slate-700">
                        /tulisan/{post.slug}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top">{post.type}</td>
                    <td className="px-4 py-3 align-top">{post.status}</td>
                    <td className="px-4 py-3 align-top">
                      {formatDate(post.published_at)}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex gap-2">
                        <AdminButton onClick={() => openEdit(post)} variant="secondary">
                          Ubah
                        </AdminButton>
                        <AdminButton
                          onClick={() => void deletePost(post)}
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
              Menampilkan {posts.length} tulisan mulai nomor {offset + 1}.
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
                disabled={posts.length < 50}
                onClick={() => changePage(offset + 50)}
                variant="secondary"
              >
                Berikutnya
              </AdminButton>
            </div>
          </div>
        </section>
      )}
      {error && status !== "error" && (
        <p className="mt-4 text-sm text-red-900" role="alert">
          {error}
        </p>
      )}

      <dialog
        aria-labelledby="post-dialog-title"
        className="m-auto max-h-[min(94dvh,70rem)] w-[min(66rem,calc(100vw-1rem))] border border-slate-400 bg-white p-0 text-slate-900 backdrop:bg-slate-950/60"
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
        <form className="p-4 sm:p-7" onSubmit={savePost}>
          <div className="mb-5 flex items-start justify-between gap-4 border-b border-slate-300 pb-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.12em] text-emerald-900">
                {editing ? "EDITOR TULISAN" : "TULISAN BARU"}
              </p>
              <h2
                className="mt-1 font-serif text-2xl font-semibold text-slate-950"
                id="post-dialog-title"
              >
                {editing ? "Ubah tulisan" : "Buat tulisan"}
              </h2>
            </div>
            <button
              aria-label="Tutup editor"
              className="min-h-11 min-w-11 border border-slate-400 text-xl hover:bg-stone-100 active:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
              onClick={closeDialog}
              type="button"
            >
              ×
            </button>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="space-y-4">
              <div>
                <AdminFieldLabel htmlFor="post-title">Judul</AdminFieldLabel>
                <input
                  className="min-h-12 w-full border border-slate-400 px-3 text-base text-slate-950 hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-emerald-900"
                  id="post-title"
                  onChange={(event) => {
                    const value = event.target.value;
                    setTitle(value);
                    if (!slugEdited) setSlug(slugFromTitle(value));
                  }}
                  required
                  value={title}
                />
              </div>
              <div>
                <AdminFieldLabel
                  htmlFor="post-slug"
                  hint="Alamat tulisan menggunakan huruf kecil dan tanda hubung."
                >
                  Slug
                </AdminFieldLabel>
                <input
                  className="min-h-11 w-full border border-slate-400 px-3 text-sm text-slate-950 hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-emerald-900"
                  id="post-slug"
                  onChange={(event) => {
                    setSlug(event.target.value);
                    setSlugEdited(true);
                  }}
                  required
                  value={slug}
                />
              </div>
              <div>
                <AdminFieldLabel htmlFor="post-excerpt">Ringkasan</AdminFieldLabel>
                <textarea
                  className="min-h-20 w-full resize-y border border-slate-400 px-3 py-2 text-sm text-slate-950 hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-emerald-900"
                  id="post-excerpt"
                  onChange={(event) => setExcerpt(event.target.value)}
                  rows={3}
                  value={excerpt}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <AdminFieldLabel htmlFor="post-type">Jenis tulisan</AdminFieldLabel>
                <select
                  className="min-h-11 w-full border border-slate-400 bg-white px-3 text-sm text-slate-950 focus-visible:outline-2 focus-visible:outline-emerald-900"
                  id="post-type"
                  onChange={(event) =>
                    setType(event.target.value as PostRecord["type"])
                  }
                  value={type}
                >
                  <option value="berita">Berita</option>
                  <option value="kajian">Kajian</option>
                  <option value="artikel">Artikel</option>
                </select>
              </div>
              <div>
                <AdminFieldLabel htmlFor="post-status">Status</AdminFieldLabel>
                <select
                  className="min-h-11 w-full border border-slate-400 bg-white px-3 text-sm text-slate-950 focus-visible:outline-2 focus-visible:outline-emerald-900"
                  id="post-status"
                  onChange={(event) =>
                    setPostStatus(event.target.value as PostRecord["status"])
                  }
                  value={postStatus}
                >
                  <option value="draft">Draf</option>
                  <option value="published">Terbit</option>
                  <option value="archived">Arsip</option>
                </select>
              </div>
              <div>
                <AdminFieldLabel htmlFor="post-published-at">
                  Waktu terbit
                </AdminFieldLabel>
                <input
                  className="min-h-11 w-full border border-slate-400 px-3 text-sm text-slate-950 focus-visible:outline-2 focus-visible:outline-emerald-900"
                  id="post-published-at"
                  onChange={(event) => setPublishedAt(event.target.value)}
                  type="datetime-local"
                  value={publishedAt}
                />
              </div>
              <div>
                <AdminFieldLabel htmlFor="post-cover" hint="Gambar dikompresi ke WebP sebelum diunggah.">
                  Sampul
                </AdminFieldLabel>
                {coverPreview && (
                  <img
                    alt="Pratinjau sampul tulisan"
                    className="mb-2 aspect-video w-full border border-slate-300 object-cover"
                    height="160"
                    src={coverPreview}
                    width="284"
                  />
                )}
                <input
                  accept="image/jpeg,image/png,image/webp"
                  className="block min-h-11 w-full border border-slate-400 bg-white px-2 py-2 text-sm text-slate-900 file:mr-2 file:min-h-8 file:border-0 file:bg-emerald-950 file:px-3 file:font-semibold file:text-white"
                  id="post-cover"
                  onChange={(event) => setCoverFile(event.target.files?.[0] ?? null)}
                  type="file"
                />
                {coverKey && (
                  <button
                    className="mt-2 min-h-10 text-sm font-medium text-red-900 underline underline-offset-4 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
                    onClick={() => {
                      setCoverKey("");
                      setCoverFile(null);
                    }}
                    type="button"
                  >
                    Hapus sampul
                  </button>
                )}
              </div>
            </div>
          </div>

          <section aria-labelledby="post-content-title" className="mt-6">
            <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p
                  className="mb-2 text-sm font-semibold text-slate-900"
                  id="post-content-title"
                >
                  Isi tulisan
                </p>
                <p className="text-xs text-slate-700">
                  Gunakan arah RTL untuk dalil dan teks Arab, atau LTR untuk tulisan Latin.
                </p>
              </div>
              <div aria-label="Arah teks" className="flex gap-2">
                <button
                  aria-pressed={direction === "ltr"}
                  className={editorButtonClass(direction === "ltr")}
                  onClick={() => changeDirection("ltr")}
                  type="button"
                >
                  LTR Latin
                </button>
                <button
                  aria-pressed={direction === "rtl"}
                  className={editorButtonClass(direction === "rtl")}
                  onClick={() => changeDirection("rtl")}
                  type="button"
                >
                  RTL عربي
                </button>
              </div>
            </div>
            <div className="mb-2 flex flex-wrap gap-2 border border-slate-300 bg-stone-100 p-2">
              <button
                aria-label="Tebalkan teks"
                aria-pressed={editor?.isActive("bold") ?? false}
                className={editorButtonClass(editor?.isActive("bold") ?? false)}
                onClick={() => editor?.chain().focus().toggleBold().run()}
                type="button"
              >
                Tebal
              </button>
              <button
                aria-label="Miringkan teks"
                aria-pressed={editor?.isActive("italic") ?? false}
                className={editorButtonClass(editor?.isActive("italic") ?? false)}
                onClick={() => editor?.chain().focus().toggleItalic().run()}
                type="button"
              >
                Miring
              </button>
              <button
                aria-pressed={editor?.isActive("heading", { level: 2 }) ?? false}
                className={editorButtonClass(
                  editor?.isActive("heading", { level: 2 }) ?? false,
                )}
                onClick={() =>
                  editor
                    ?.chain()
                    .focus()
                    .toggleHeading({ level: 2 })
                    .run()
                }
                type="button"
              >
                Subjudul
              </button>
              <button
                aria-pressed={editor?.isActive("bulletList") ?? false}
                className={editorButtonClass(editor?.isActive("bulletList") ?? false)}
                onClick={() => editor?.chain().focus().toggleBulletList().run()}
                type="button"
              >
                Daftar
              </button>
              <button
                aria-pressed={editor?.isActive("blockquote") ?? false}
                className={editorButtonClass(editor?.isActive("blockquote") ?? false)}
                onClick={() => editor?.chain().focus().toggleBlockquote().run()}
                type="button"
              >
                Kutipan
              </button>
            </div>
            <div
              aria-labelledby="post-content-title"
              className="border border-slate-400 bg-white"
              id="post-content"
            >
              <EditorContent editor={editor} />
            </div>
          </section>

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
              {saving ? "Menyimpan..." : "Simpan tulisan"}
            </AdminButton>
          </div>
        </form>
      </dialog>
    </div>
  );
}
