export type AuthRole = "super_admin" | "admin_media" | "admin_psb";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: AuthRole;
}

export interface LoginResponse {
  user: AuthUser;
  token: string;
  token_type: "Bearer";
}
