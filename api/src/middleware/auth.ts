import { verify } from "hono/jwt";
import type { MiddlewareHandler } from "hono";
import type { AppEnv, AuthRole, AuthUser } from "../types";

const AUTH_ROLES: readonly AuthRole[] = [
  "super_admin",
  "admin_media",
  "admin_psb",
];

function isAuthRole(role: unknown): role is AuthRole {
  return (
    typeof role === "string" &&
    AUTH_ROLES.some((allowedRole) => allowedRole === role)
  );
}

export const auth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const authorization = c.req.header("Authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    return c.json({ error: "Authentication required." }, 401);
  }
  if (new TextEncoder().encode(c.env.JWT_SECRET).length < 32) {
    return c.json({ error: "Authentication is not configured correctly." }, 500);
  }

  let payload;
  try {
    payload = await verify(token, c.env.JWT_SECRET, "HS256");
  } catch {
    return c.json({ error: "Invalid or expired access token." }, 401);
  }

  const role = payload.role;
  if (
    typeof payload.sub !== "string" ||
    typeof payload.exp !== "number" ||
    !isAuthRole(role)
  ) {
    return c.json({ error: "Invalid access token claims." }, 401);
  }

  const account = await c.env.DB.prepare(
    "SELECT id, email, name, role FROM users WHERE id = ? AND is_active = 1",
  )
    .bind(payload.sub)
    .first<{ id: string; email: string; name: string; role: AuthRole }>();
  if (!account || account.role !== role) {
    return c.json({ error: "Account is inactive or its access has changed." }, 401);
  }

  const user: AuthUser = {
    id: account.id,
    email: account.email,
    name: account.name,
    role: account.role,
  };
  c.set("user", user);
  await next();
};

export const authMiddleware = auth;

export function requireRole(
  ...allowedRoles: AuthRole[]
): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "Authentication required." }, 401);
    }
    if (!allowedRoles.includes(user.role)) {
      return c.json({ error: "You do not have permission to access this resource." }, 403);
    }
    await next();
  };
}
