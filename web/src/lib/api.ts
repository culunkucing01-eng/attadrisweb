const API_BASE_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");
export const AUTH_TOKEN_KEY = "attadris_access_token";

function requestPath(path: string): string {
  const queryIndex = path.indexOf("?");
  const pathname = queryIndex === -1 ? path : path.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : path.slice(queryIndex);
  const workerPath = pathname.replace(/^\/api(?=\/|$)/, "") || "/";

  if (!API_BASE_URL) {
    return path;
  }
  return `${API_BASE_URL}${workerPath}${query}`;
}

function isAdminPath(path: string): boolean {
  let pathname = path;
  if (/^https?:\/\//i.test(path)) {
    pathname = new URL(path).pathname;
  } else {
    pathname = path.split("?", 1)[0];
  }
  return /^\/(?:api\/)?admin(?:\/|$)/.test(pathname);
}

export async function apiFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  const adminRequest = isAdminPath(path);
  if (adminRequest && typeof window !== "undefined") {
    const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const response = await fetch(requestPath(path), { ...init, headers });
  if (response.status === 401 && adminRequest && typeof window !== "undefined") {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    if (window.location.pathname !== "/admin/login") {
      window.location.assign("/admin/login");
    }
  }
  return response;
}
