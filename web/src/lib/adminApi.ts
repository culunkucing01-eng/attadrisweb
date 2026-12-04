import { apiFetch } from "./api";
import { compressImage } from "./imageCompressor";

export interface AdminList<T> {
  data: T[];
  limit?: number;
  offset?: number;
}

export interface AdminUploadResult {
  key: string;
  content_type: string;
  size: number;
}

function messageFromPayload(payload: unknown, fallback: string): string {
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

export async function adminRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await apiFetch(`/api/admin${path}`, init);
  if (response.status === 204) {
    return undefined as T;
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Respons server tidak dapat dibaca.");
  }
  if (!response.ok) {
    throw new Error(
      messageFromPayload(payload, `Permintaan gagal (${response.status}).`),
    );
  }
  return payload as T;
}

export function adminJson(
  method: "POST" | "PATCH",
  value: unknown,
): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(value),
  };
}

export async function uploadAdminMedia(file: File): Promise<AdminUploadResult> {
  const optimized = await compressImage(file);
  const form = new FormData();
  form.set("file", optimized);
  return adminRequest<AdminUploadResult>("/media/upload", {
    method: "POST",
    body: form,
  });
}

export function publicAdminMediaUrl(key: string | null | undefined): string | null {
  if (!key || !key.startsWith("media/")) return null;
  const apiBase = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");
  const encoded = key.split("/").map(encodeURIComponent).join("/");
  return apiBase ? `${apiBase}/media/${encoded}` : `/api/media/${encoded}`;
}
