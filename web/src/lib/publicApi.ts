import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "./api";

export interface PublicContactSettings {
  whatsapp_psb?: string;
  whatsapp_humas?: string;
}

export interface PublicHomeData {
  announcements: PublicAnnouncement[];
  posts: PublicPost[];
  programs: PublicProgram[];
  teachers: PublicTeacher[];
  testimonials: PublicTestimonial[];
  contacts: PublicContactSettings;
}

export interface PublicAnnouncement {
  id: string;
  title: string;
  content: string;
}

export interface PublicPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content?: string;
  type: "berita" | "kajian" | "artikel";
  cover_image_key: string | null;
  published_at: string | null;
}

export interface PublicProgram {
  id: string;
  slug: string;
  title: string;
  description: string;
  image_key: string | null;
  curriculum?: string | null;
  daily_schedule_json?: string | null;
}

export interface PublicTeacher {
  id: string;
  name: string;
  title: string | null;
  biography: string | null;
  photo_key: string | null;
}

export interface PublicTestimonial {
  id: string;
  name: string;
  relationship: string;
  quote: string;
  photo_key: string | null;
}

export interface PublicGalleryItem {
  id: string;
  title: string;
  description: string | null;
  image_key: string;
  alt_text: string;
  category: string | null;
  media_type: "photo" | "video";
  video_url: string | null;
}

export interface PublicFaq {
  id: string;
  question: string;
  answer: string;
  category: string | null;
}

export interface RegistrationWave {
  id: string;
  name: string;
  academic_year: string;
  registration_starts_at: string;
  registration_ends_at: string;
}

export type ResourceState<T> =
  | { status: "loading"; data: null; error: null }
  | { status: "ready"; data: T; error: null }
  | { status: "error"; data: null; error: string };

function responseError(payload: unknown, fallback: string): string {
  if (
    payload !== null &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string"
  ) {
    return payload.error;
  }
  return fallback;
}

export async function fetchJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await apiFetch(path, { signal });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Server mengirim respons yang tidak dapat dibaca.");
  }
  if (!response.ok) {
    throw new Error(responseError(payload, `Permintaan gagal (${response.status}).`));
  }
  return payload as T;
}

export function usePublicData<T>(path: string): {
  state: ResourceState<T>;
  reload: () => void;
} {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    path: string;
    attempt: number;
    state: ResourceState<T>;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchJson<T>(path, controller.signal)
      .then((data) =>
        setResult({
          path,
          attempt,
          state: { status: "ready", data, error: null },
        }),
      )
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          path,
          attempt,
          state: {
            status: "error",
            data: null,
            error:
              error instanceof Error
                ? error.message
                : "Data tidak dapat dimuat. Silakan coba kembali.",
          },
        });
      });
    return () => controller.abort();
  }, [path, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const state =
    result?.path === path && result.attempt === attempt
      ? result.state
      : { status: "loading" as const, data: null, error: null };
  return { state, reload };
}

export function publicMediaUrl(key: string): string {
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  const apiBase = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");
  const path = `/media/${encodedKey}`;
  return apiBase ? `${apiBase}${path}` : `/api${path}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function whatsappHref(value: string | undefined, message: string): string | null {
  if (!value) return null;
  const digits = value.replace(/\D/g, "");
  const phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  if (phone.length < 8) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
