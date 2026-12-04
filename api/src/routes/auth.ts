import { Hono } from "hono";
import { sign } from "hono/jwt";
import type { AppEnv, AuthRole, AuthUser } from "../types";
import { hashPassword, verifyPassword } from "../utils/crypto";
import { writeAuditLog } from "../utils/audit";

const authRoutes = new Hono<AppEnv>();
const TOKEN_LIFETIME_SECONDS = 60 * 60 * 8;

interface Credentials {
  email: string;
  password: string;
}

interface BootstrapInput extends Credentials {
  name: string;
}

interface StoredUser extends AuthUser {
  role: AuthRole;
  password_hash: string;
  is_active: number;
}

async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function createAccessToken(user: AuthUser, secret: string): Promise<string> {
  const issuedAt = Math.floor(Date.now() / 1000);
  return sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      iat: issuedAt,
      exp: issuedAt + TOKEN_LIFETIME_SECONDS,
    },
    secret,
    "HS256",
  );
}

authRoutes.post("/bootstrap", async (c) => {
  if (new TextEncoder().encode(c.env.JWT_SECRET).length < 32) {
    return c.json({ error: "JWT_SECRET must be configured with at least 32 bytes." }, 503);
  }
  const input = await readJson<BootstrapInput>(c.req.raw);
  if (
    !input ||
    typeof input.name !== "string" ||
    input.name.trim().length < 2 ||
    typeof input.email !== "string" ||
    !isValidEmail(input.email) ||
    typeof input.password !== "string" ||
    input.password.length < 12
  ) {
    return c.json(
      { error: "Provide a name, valid email, and password of at least 12 characters." },
      400,
    );
  }

  const existingUser = await c.env.DB.prepare("SELECT 1 FROM users LIMIT 1").first();
  if (existingUser) {
    return c.json({ error: "Bootstrap has already been completed." }, 409);
  }

  const user: AuthUser = {
    id: crypto.randomUUID(),
    email: input.email.trim().toLowerCase(),
    name: input.name.trim(),
    role: "super_admin",
  };
  const passwordHash = await hashPassword(input.password);
  const inserted = await c.env.DB.prepare(
    `INSERT INTO users (id, email, password_hash, name, role)
     SELECT ?, ?, ?, ?, 'super_admin'
     WHERE NOT EXISTS (SELECT 1 FROM users)`,
  )
    .bind(user.id, user.email, passwordHash, user.name)
    .run();

  if (inserted.meta.changes !== 1) {
    return c.json({ error: "Bootstrap has already been completed." }, 409);
  }

  await writeAuditLog(c.env, {
    actorId: user.id,
    action: "CREATE",
    entityType: "users",
    entityId: user.id,
    metadata: { role: user.role },
    request: c.req.raw,
  });

  const token = await createAccessToken(user, c.env.JWT_SECRET);
  return c.json({ user, token, token_type: "Bearer" }, 201);
});

authRoutes.post("/login", async (c) => {
  if (new TextEncoder().encode(c.env.JWT_SECRET).length < 32) {
    return c.json({ error: "JWT_SECRET must be configured with at least 32 bytes." }, 503);
  }
  const input = await readJson<Credentials>(c.req.raw);
  if (
    !input ||
    typeof input.email !== "string" ||
    !isValidEmail(input.email) ||
    typeof input.password !== "string" ||
    input.password.length === 0
  ) {
    return c.json({ error: "Provide a valid email and password." }, 400);
  }

  const user = await c.env.DB.prepare(
    `SELECT id, email, name, role, password_hash, is_active
     FROM users WHERE email = ? COLLATE NOCASE LIMIT 1`,
  )
    .bind(input.email.trim())
    .first<StoredUser>();

  if (!user || user.is_active !== 1 || !(await verifyPassword(input.password, user.password_hash))) {
    return c.json({ error: "Invalid email or password." }, 401);
  }

  const authUser: AuthUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
  await c.env.DB.prepare(
    "UPDATE users SET last_login_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?",
  )
    .bind(user.id)
    .run();
  await writeAuditLog(c.env, {
    actorId: user.id,
    action: "LOGIN",
    entityType: "users",
    entityId: user.id,
    request: c.req.raw,
  });

  const token = await createAccessToken(authUser, c.env.JWT_SECRET);
  return c.json({ user: authUser, token, token_type: "Bearer" });
});

export default authRoutes;
