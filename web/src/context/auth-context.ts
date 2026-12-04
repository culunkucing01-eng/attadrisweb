import { createContext } from "react";
import type { AuthRole, AuthUser } from "../types/auth";

export interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function isAuthRole(value: unknown): value is AuthRole {
  return (
    value === "super_admin" ||
    value === "admin_media" ||
    value === "admin_psb"
  );
}
