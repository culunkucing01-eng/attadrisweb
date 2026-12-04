import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiFetch, AUTH_TOKEN_KEY } from "../lib/api";
import { AuthContext, isAuthRole } from "./auth-context";
import type { AuthUser, LoginResponse } from "../types/auth";

function userFromToken(token: string): AuthUser | null {
  const payload = token.split(".")[1];
  if (!payload) return null;

  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const decoded = atob(padded);
    const bytes = Uint8Array.from(decoded, (character) => character.charCodeAt(0));
    const claims: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (claims === null || typeof claims !== "object") return null;

    const record = claims as Record<string, unknown>;
    if (
      typeof record.sub !== "string" ||
      typeof record.email !== "string" ||
      typeof record.name !== "string" ||
      typeof record.exp !== "number" ||
      record.exp <= Math.floor(Date.now() / 1000) ||
      !isAuthRole(record.role)
    ) {
      return null;
    }
    return {
      id: record.sub,
      email: record.email,
      name: record.name,
      role: record.role,
    };
  } catch {
    return null;
  }
}

function isLoginResponse(value: unknown): value is LoginResponse {
  if (value === null || typeof value !== "object") return false;
  const response = value as Partial<LoginResponse>;
  const user = response.user;
  return (
    typeof response.token === "string" &&
    response.token_type === "Bearer" &&
    user !== undefined &&
    typeof user.id === "string" &&
    typeof user.email === "string" &&
    typeof user.name === "string" &&
    isAuthRole(user.role)
  );
}

function errorMessage(value: unknown): string {
  if (value !== null && typeof value === "object" && "error" in value) {
    const error = value.error;
    if (typeof error === "string") return error;
  }
  return "Tidak dapat masuk. Periksa kembali kredensial Anda.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    if (typeof window === "undefined") return null;
    const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
    const restoredUser = token ? userFromToken(token) : null;
    if (!restoredUser) {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
    return restoredUser;
  });
  const login = useCallback(async (email: string, password: string) => {
    const response = await apiFetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const result: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(errorMessage(result));
    }
    if (!isLoginResponse(result)) {
      throw new Error("Respons login dari server tidak valid.");
    }

    window.localStorage.setItem(AUTH_TOKEN_KEY, result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(() => {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: user !== null,
      login,
      logout,
    }),
    [user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
