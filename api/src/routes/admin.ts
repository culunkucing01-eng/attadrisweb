import { Hono } from "hono";
import type { Context } from "hono";
import type { AppEnv, AuthRole } from "../types";
import { authMiddleware, requireRole } from "../middleware/auth";
import { hashPassword } from "../utils/crypto";
import { writeAuditLog } from "../utils/audit";
import {
  fileMatchesDeclaredType,
  MEDIA_STORAGE_UNAVAILABLE,
} from "../utils/media";

const adminRoutes = new Hono<AppEnv>();
const CONTENT_ROLES: AuthRole[] = ["super_admin", "admin_media"];
const PSB_ROLES: AuthRole[] = ["super_admin", "admin_psb"];
const MAX_PAGE_SIZE = 100;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const PSB_DOCUMENT_FIELDS: Record<string, string> = {
  photo: "doc_photo_key",
  kk: "doc_kk_key",
  akta: "doc_akta_key",
};
const MEDIA_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "video/mp4": "mp4",
};

interface CrudResource {
  table: string;
  primaryKey: string;
  fields: string[];
  required: string[];
  select: string[];
  orderBy: string;
  roles: AuthRole[];
  entityType: string;
  createdBy?: boolean;
  authorId?: boolean;
  updatedBy?: boolean;
  booleanFields?: string[];
}

type JsonObject = Record<string, unknown>;

async function readJsonObject(
  c: Context<AppEnv>,
): Promise<{ body: JsonObject } | { response: Response }> {
  let value: unknown;
  try {
    value = await c.req.json();
  } catch {
    return { response: c.json({ error: "Request body must be valid JSON." }, 400) };
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return { response: c.json({ error: "Request body must be a JSON object." }, 400) };
  }
  return { body: value as JsonObject };
}

function isAuthRole(value: unknown): value is AuthRole {
  return (
    value === "super_admin" ||
    value === "admin_media" ||
    value === "admin_psb"
  );
}

function pageParameters(url: URL): { limit: number; offset: number } {
  const parsedLimit = Number.parseInt(url.searchParams.get("limit") ?? "50", 10);
  const parsedOffset = Number.parseInt(url.searchParams.get("offset") ?? "0", 10);
  return {
    limit:
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, MAX_PAGE_SIZE)
        : 50,
    offset: Number.isFinite(parsedOffset) && parsedOffset > 0 ? parsedOffset : 0,
  };
}

function normalizeFields(
  body: JsonObject,
  resource: CrudResource,
  requireAll: boolean,
): { values: Record<string, unknown> } | { error: string } {
  const unknownFields = Object.keys(body).filter(
    (key) => !resource.fields.includes(key),
  );
  if (unknownFields.length > 0) {
    return { error: `Unsupported field: ${unknownFields[0]}` };
  }

  const missing = requireAll
    ? resource.required.filter(
        (field) =>
          !(field in body) ||
          body[field] === null ||
          body[field] === undefined ||
          body[field] === "",
      )
    : [];
  if (missing.length > 0) {
    return { error: `Missing required field: ${missing[0]}` };
  }

  const values: Record<string, unknown> = {};
  for (const [field, rawValue] of Object.entries(body)) {
    if (resource.booleanFields?.includes(field)) {
      if (rawValue === true || rawValue === 1) {
        values[field] = 1;
      } else if (rawValue === false || rawValue === 0) {
        values[field] = 0;
      } else {
        return { error: `${field} must be a boolean.` };
      }
    } else if (
      rawValue === null ||
      typeof rawValue === "string" ||
      typeof rawValue === "number"
    ) {
      values[field] = rawValue;
    } else {
      return { error: `${field} must be a string, number, or null.` };
    }
  }
  return { values };
}

function registerCrud(
  path: string,
  resource: CrudResource,
): void {
  adminRoutes.get(path, requireRole(...resource.roles), async (c) => {
    const { limit, offset } = pageParameters(new URL(c.req.url));
    const rows = await c.env.DB.prepare(
      `SELECT ${resource.select.join(", ")} FROM ${resource.table}
       ORDER BY ${resource.orderBy} LIMIT ? OFFSET ?`,
    )
      .bind(limit, offset)
      .all();
    return c.json({ data: rows.results, limit, offset });
  });

  adminRoutes.post(path, requireRole(...resource.roles), async (c) => {
    const parsed = await readJsonObject(c);
    if ("response" in parsed) return parsed.response;

    const normalized = normalizeFields(parsed.body, resource, true);
    if ("error" in normalized) {
      return c.json({ error: normalized.error }, 400);
    }

    const actor = c.get("user");
    const id = resource.primaryKey === "id" ? crypto.randomUUID() : undefined;
    const values: Record<string, unknown> = {
      ...(id ? { [resource.primaryKey]: id } : {}),
      ...normalized.values,
      ...(resource.createdBy ? { created_by: actor.id } : {}),
      ...(resource.authorId ? { author_id: actor.id } : {}),
      ...(resource.updatedBy ? { updated_by: actor.id } : {}),
    };
    const columns = Object.keys(values);
    const statement = await c.env.DB.prepare(
      `INSERT INTO ${resource.table} (${columns.join(", ")})
       VALUES (${columns.map(() => "?").join(", ")})`,
    )
      .bind(...columns.map((column) => values[column]))
      .run();
    const entityId = String(values[resource.primaryKey]);
    await writeAuditLog(c.env, {
      actorId: actor.id,
      action: "CREATE",
      entityType: resource.entityType,
      entityId,
      metadata: { fields: Object.keys(normalized.values) },
      request: c.req.raw,
    });
    return c.json(
      { id: entityId, changes: statement.meta.changes },
      201,
    );
  });

  adminRoutes.patch(`${path}/:id`, requireRole(...resource.roles), async (c) => {
    const parsed = await readJsonObject(c);
    if ("response" in parsed) return parsed.response;
    const normalized = normalizeFields(parsed.body, resource, false);
    if ("error" in normalized) {
      return c.json({ error: normalized.error }, 400);
    }
    const fields = Object.keys(normalized.values);
    if (fields.length === 0) {
      return c.json({ error: "Provide at least one field to update." }, 400);
    }

    const actor = c.get("user");
    const updates: Record<string, unknown> = {
      ...normalized.values,
      updated_at: new Date().toISOString(),
      ...(resource.updatedBy ? { updated_by: actor.id } : {}),
    };
    const updateFields = Object.keys(updates);
    const result = await c.env.DB.prepare(
      `UPDATE ${resource.table}
       SET ${updateFields.map((field) => `${field} = ?`).join(", ")}
       WHERE ${resource.primaryKey} = ?`,
    )
      .bind(
        ...updateFields.map((field) => updates[field]),
        c.req.param("id"),
      )
      .run();
    if (result.meta.changes === 0) {
      return c.json({ error: "Record not found." }, 404);
    }
    await writeAuditLog(c.env, {
      actorId: actor.id,
      action: fields.some((field) => field === "status" || field === "is_published")
        ? "STATUS_CHANGE"
        : "UPDATE",
      entityType: resource.entityType,
      entityId: c.req.param("id"),
      metadata: { fields },
      request: c.req.raw,
    });
    return c.json({ id: c.req.param("id"), changes: result.meta.changes });
  });

  adminRoutes.delete(`${path}/:id`, requireRole(...resource.roles), async (c) => {
    const id = c.req.param("id");
    const result = await c.env.DB.prepare(
      `DELETE FROM ${resource.table} WHERE ${resource.primaryKey} = ?`,
    )
      .bind(id)
      .run();
    if (result.meta.changes === 0) {
      return c.json({ error: "Record not found." }, 404);
    }
    await writeAuditLog(c.env, {
      actorId: c.get("user").id,
      action: "DELETE",
      entityType: resource.entityType,
      entityId: id,
      request: c.req.raw,
    });
    return c.body(null, 204);
  });
}

adminRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "no-store");
  await next();
});
adminRoutes.use("*", authMiddleware);

adminRoutes.get("/dashboard", requireRole("super_admin", "admin_media", "admin_psb"), async (c) => {
  const [posts, registrations, pendingRegistrations, waves, users] =
    await Promise.all([
      c.env.DB.prepare("SELECT COUNT(*) AS count FROM posts").first<{ count: number }>(),
      c.env.DB.prepare("SELECT COUNT(*) AS count FROM psb_registrations").first<{ count: number }>(),
      c.env.DB.prepare(
        "SELECT COUNT(*) AS count FROM psb_registrations WHERE status = 'submitted'",
      ).first<{ count: number }>(),
      c.env.DB.prepare(
        "SELECT COUNT(*) AS count FROM psb_waves WHERE status = 'open'",
      ).first<{ count: number }>(),
      c.env.DB.prepare(
        "SELECT COUNT(*) AS count FROM users WHERE is_active = 1",
      ).first<{ count: number }>(),
    ]);
  return c.json({
    posts: posts?.count ?? 0,
    psb_registrations: registrations?.count ?? 0,
    pending_psb_registrations: pendingRegistrations?.count ?? 0,
    open_psb_waves: waves?.count ?? 0,
    active_users: users?.count ?? 0,
  });
});

registerCrud("/posts", {
  table: "posts",
  primaryKey: "id",
  fields: ["slug", "title", "excerpt", "content", "type", "status", "cover_image_key", "published_at"],
  required: ["slug", "title", "content", "type"],
  select: ["id", "slug", "title", "excerpt", "content", "type", "status", "cover_image_key", "published_at", "author_id", "created_at", "updated_at"],
  orderBy: "created_at DESC",
  roles: CONTENT_ROLES,
  entityType: "posts",
  authorId: true,
});
registerCrud("/announcements", {
  table: "announcements",
  primaryKey: "id",
  fields: ["title", "content", "is_published", "starts_at", "ends_at"],
  required: ["title", "content"],
  select: ["id", "title", "content", "is_published", "starts_at", "ends_at", "created_by", "created_at", "updated_at"],
  orderBy: "created_at DESC",
  roles: CONTENT_ROLES,
  entityType: "announcements",
  createdBy: true,
  updatedBy: true,
  booleanFields: ["is_published"],
});
registerCrud("/gallery", {
  table: "gallery_items",
  primaryKey: "id",
  fields: ["title", "description", "image_key", "alt_text", "category", "sort_order", "is_published", "media_type", "video_url"],
  required: ["title", "image_key"],
  select: ["id", "title", "description", "image_key", "alt_text", "category", "sort_order", "is_published", "media_type", "video_url", "created_by", "created_at", "updated_at"],
  orderBy: "sort_order, created_at DESC",
  roles: CONTENT_ROLES,
  entityType: "gallery_items",
  createdBy: true,
  booleanFields: ["is_published"],
});
registerCrud("/teachers", {
  table: "teachers",
  primaryKey: "id",
  fields: ["name", "title", "biography", "photo_key", "sort_order", "is_published"],
  required: ["name"],
  select: ["id", "name", "title", "biography", "photo_key", "sort_order", "is_published", "created_at", "updated_at"],
  orderBy: "sort_order, name",
  roles: CONTENT_ROLES,
  entityType: "teachers",
  booleanFields: ["is_published"],
});
registerCrud("/programs", {
  table: "programs",
  primaryKey: "id",
  fields: ["slug", "title", "description", "image_key", "curriculum", "daily_schedule_json", "sort_order", "is_published"],
  required: ["slug", "title", "description"],
  select: ["id", "slug", "title", "description", "image_key", "curriculum", "daily_schedule_json", "sort_order", "is_published", "created_at", "updated_at"],
  orderBy: "sort_order, title",
  roles: CONTENT_ROLES,
  entityType: "programs",
  booleanFields: ["is_published"],
});
registerCrud("/testimonials", {
  table: "testimonials",
  primaryKey: "id",
  fields: ["name", "relationship", "quote", "photo_key", "sort_order", "is_published"],
  required: ["name", "relationship", "quote"],
  select: ["id", "name", "relationship", "quote", "photo_key", "sort_order", "is_published", "created_at", "updated_at"],
  orderBy: "sort_order, created_at DESC",
  roles: CONTENT_ROLES,
  entityType: "testimonials",
  booleanFields: ["is_published"],
});
registerCrud("/faqs", {
  table: "faqs",
  primaryKey: "id",
  fields: ["question", "answer", "category", "sort_order", "is_published"],
  required: ["question", "answer"],
  select: ["id", "question", "answer", "category", "sort_order", "is_published", "created_at", "updated_at"],
  orderBy: "sort_order, question",
  roles: CONTENT_ROLES,
  entityType: "faqs",
  booleanFields: ["is_published"],
});
registerCrud("/psb/waves", {
  table: "psb_waves",
  primaryKey: "id",
  fields: ["name", "academic_year", "registration_starts_at", "registration_ends_at", "status"],
  required: ["name", "academic_year", "registration_starts_at", "registration_ends_at"],
  select: ["id", "name", "academic_year", "registration_starts_at", "registration_ends_at", "status", "created_by", "created_at", "updated_at"],
  orderBy: "registration_starts_at DESC",
  roles: PSB_ROLES,
  entityType: "psb_waves",
  createdBy: true,
});
registerCrud("/site_settings", {
  table: "site_settings",
  primaryKey: "key",
  fields: ["key", "value"],
  required: ["key", "value"],
  select: ["key", "value", "updated_by", "updated_at"],
  orderBy: "key",
  roles: ["super_admin"],
  entityType: "site_settings",
  updatedBy: true,
});

adminRoutes.post("/media/upload", requireRole(...CONTENT_ROLES), async (c) => {
  if (!c.env.MEDIA_BUCKET) {
    return c.json({ error: MEDIA_STORAGE_UNAVAILABLE }, 503);
  }

  let form: FormData;
  try {
    form = await c.req.raw.formData();
  } catch {
    return c.json({ error: "Expected multipart form data." }, 400);
  }
  const file = form.get("file");
  if (
    file === null ||
    typeof file === "string" ||
    file.size === 0 ||
    file.size > MAX_UPLOAD_BYTES
  ) {
    return c.json({ error: "Provide a file no larger than 10 MB." }, 400);
  }
  const extension = MEDIA_TYPES[file.type];
  if (!extension) {
    return c.json({ error: "Unsupported media type." }, 415);
  }
  if (!(await fileMatchesDeclaredType(file))) {
    return c.json({ error: "File content does not match its declared media type." }, 415);
  }

  const key = `media/${crypto.randomUUID()}.${extension}`;
  await c.env.MEDIA_BUCKET.put(key, file.stream(), {
    httpMetadata: {
      contentType: file.type,
      contentDisposition: "attachment",
    },
  });
  await writeAuditLog(c.env, {
    actorId: c.get("user").id,
    action: "CREATE",
    entityType: "media",
    entityId: key,
    metadata: { contentType: file.type, size: file.size },
    request: c.req.raw,
  });
  return c.json({ key, content_type: file.type, size: file.size }, 201);
});

adminRoutes.get("/psb/registrations", requireRole(...PSB_ROLES), async (c) => {
  const { limit, offset } = pageParameters(new URL(c.req.url));
  const status = c.req.query("status");
  const waveId = c.req.query("wave_id");
  const search = (c.req.query("q") ?? "").trim();
  if (search.length > 100) {
    return c.json({ error: "Search query must be 100 characters or fewer." }, 400);
  }

  const conditions: string[] = [];
  const values: string[] = [];
  if (status) {
    conditions.push("r.status = ?");
    values.push(status);
  }
  if (waveId) {
    conditions.push("r.wave_id = ?");
    values.push(waveId);
  }
  if (search) {
    conditions.push(
      `(instr(lower(r.registration_number), lower(?)) > 0
        OR instr(lower(r.applicant_name), lower(?)) > 0
        OR instr(lower(r.guardian_name), lower(?)) > 0
        OR instr(lower(r.guardian_phone), lower(?)) > 0)`,
    );
    values.push(search, search, search, search);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const rows = await c.env.DB.prepare(
    `SELECT r.id, r.wave_id, w.name AS wave_name, r.registration_number,
            r.applicant_name, r.applicant_birth_date, r.applicant_gender,
            r.guardian_name, r.guardian_phone, r.address, r.status, r.notes,
            r.doc_photo_key, r.doc_kk_key, r.doc_akta_key, r.reviewed_by,
            r.reviewed_at, r.created_at, r.updated_at
     FROM psb_registrations r JOIN psb_waves w ON w.id = r.wave_id
     ${where} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`,
  )
    .bind(...values, limit, offset)
    .all();
  return c.json({ data: rows.results, limit, offset });
});

adminRoutes.get(
  "/psb/registrations/:id/documents/:kind",
  requireRole(...PSB_ROLES),
  async (c) => {
    const kind = c.req.param("kind");
    const field = Object.prototype.hasOwnProperty.call(PSB_DOCUMENT_FIELDS, kind)
      ? PSB_DOCUMENT_FIELDS[kind]
      : undefined;
    if (!field) {
      return c.json({ error: "Document not found." }, 404);
    }
    if (!c.env.MEDIA_BUCKET) {
      return c.json({ error: MEDIA_STORAGE_UNAVAILABLE }, 503);
    }

    const registration = await c.env.DB.prepare(
      `SELECT ${field} AS document_key
       FROM psb_registrations WHERE id = ?`,
    )
      .bind(c.req.param("id"))
      .first<{ document_key: string | null }>();
    const key = registration?.document_key;
    if (!key || !key.startsWith(`psb/${c.req.param("id")}/`)) {
      return c.json({ error: "Document not found." }, 404);
    }

    const object = await c.env.MEDIA_BUCKET.get(key);
    if (!object) {
      return c.json({ error: "Document not found." }, 404);
    }
    const contentType = object.httpMetadata?.contentType;
    if (
      !contentType ||
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf",
      ].includes(contentType)
    ) {
      return c.json({ error: "Unsupported document type." }, 415);
    }
    return c.body(object.body, 200, {
      "Cache-Control": "private, no-store",
      "Content-Disposition": "inline",
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
    });
  },
);

adminRoutes.patch(
  "/psb/registrations/:id/status",
  requireRole(...PSB_ROLES),
  async (c) => {
    const parsed = await readJsonObject(c);
    if ("response" in parsed) return parsed.response;
    const { status, notes } = parsed.body;
    const validStatuses = ["submitted", "reviewing", "accepted", "rejected", "withdrawn"];
    if (
      typeof status !== "string" ||
      !validStatuses.includes(status) ||
      (notes !== undefined && notes !== null && typeof notes !== "string")
    ) {
      return c.json({ error: "Invalid registration status or notes." }, 400);
    }
    const actor = c.get("user");
    const result = await c.env.DB.prepare(
      `UPDATE psb_registrations
       SET status = ?,
           notes = CASE WHEN ? = 1 THEN ? ELSE notes END,
           reviewed_by = ?,
           reviewed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ?`,
    )
      .bind(
        status,
        notes === undefined ? 0 : 1,
        notes ?? null,
        actor.id,
        c.req.param("id"),
      )
      .run();
    if (result.meta.changes === 0) {
      return c.json({ error: "Registration not found." }, 404);
    }
    await writeAuditLog(c.env, {
      actorId: actor.id,
      action: "STATUS_CHANGE",
      entityType: "psb_registrations",
      entityId: c.req.param("id"),
      metadata: {
        status,
        fields: ["status", ...(notes === undefined ? [] : ["notes"])],
      },
      request: c.req.raw,
    });
    return c.json({ id: c.req.param("id"), status });
  },
);

adminRoutes.get("/audit-logs", requireRole("super_admin"), async (c) => {
  const { limit, offset } = pageParameters(new URL(c.req.url));
  const entityType = c.req.query("entity_type");
  const actorId = c.req.query("actor_id");
  const conditions: string[] = [];
  const values: string[] = [];
  if (entityType) {
    conditions.push("a.entity_type = ?");
    values.push(entityType);
  }
  if (actorId) {
    conditions.push("a.actor_id = ?");
    values.push(actorId);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const rows = await c.env.DB.prepare(
    `SELECT a.id, a.actor_id, u.email AS actor_email, u.name AS actor_name,
            a.action, a.entity_type, a.entity_id, a.metadata_json,
            a.ip_address, a.user_agent, a.created_at
     FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id
     ${where} ORDER BY a.created_at DESC LIMIT ? OFFSET ?`,
  )
    .bind(...values, limit, offset)
    .all();
  return c.json({ data: rows.results, limit, offset });
});

adminRoutes.get("/users", requireRole("super_admin"), async (c) => {
  const { limit, offset } = pageParameters(new URL(c.req.url));
  const rows = await c.env.DB.prepare(
    `SELECT id, email, name, role, is_active, last_login_at, created_at, updated_at
     FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?`,
  )
    .bind(limit, offset)
    .all();
  return c.json({ data: rows.results, limit, offset });
});

adminRoutes.post("/users", requireRole("super_admin"), async (c) => {
  const parsed = await readJsonObject(c);
  if ("response" in parsed) return parsed.response;
  const { email, name, password, role, is_active } = parsed.body;
  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof name !== "string" ||
    name.trim().length < 2 ||
    typeof password !== "string" ||
    password.length < 12 ||
    !isAuthRole(role) ||
    (is_active !== undefined &&
      is_active !== true &&
      is_active !== false &&
      is_active !== 0 &&
      is_active !== 1)
  ) {
    return c.json({ error: "Invalid user data; passwords must be at least 12 characters." }, 400);
  }
  const id = crypto.randomUUID();
  const active = is_active === false || is_active === 0 ? 0 : 1;
  const result = await c.env.DB.prepare(
    `INSERT INTO users (id, email, password_hash, name, role, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      email.trim().toLowerCase(),
      await hashPassword(password),
      name.trim(),
      role,
      active,
    )
    .run();
  await writeAuditLog(c.env, {
    actorId: c.get("user").id,
    action: "CREATE",
    entityType: "users",
    entityId: id,
    metadata: { email: email.trim().toLowerCase(), role, is_active: active },
    request: c.req.raw,
  });
  return c.json({ id, changes: result.meta.changes }, 201);
});

async function preserveActiveSuperAdmin(
  db: AppEnv["Bindings"]["DB"],
  targetId: string,
  nextRole?: unknown,
  nextActive?: unknown,
): Promise<boolean> {
  const current = await db.prepare(
    "SELECT role, is_active FROM users WHERE id = ?",
  )
    .bind(targetId)
    .first<{ role: string; is_active: number }>();
  if (
    !current ||
    current.role !== "super_admin" ||
    current.is_active !== 1 ||
    (nextRole === undefined && nextActive === undefined) ||
    (nextRole === undefined || nextRole === "super_admin") &&
      (nextActive === undefined || nextActive === true || nextActive === 1)
  ) {
    return true;
  }
  const count = await db.prepare(
    "SELECT COUNT(*) AS count FROM users WHERE role = 'super_admin' AND is_active = 1",
  ).first<{ count: number }>();
  return (count?.count ?? 0) > 1;
}

adminRoutes.patch("/users/:id", requireRole("super_admin"), async (c) => {
  const parsed = await readJsonObject(c);
  if ("response" in parsed) return parsed.response;
  const input = parsed.body;
  const allowed = ["email", "name", "password", "role", "is_active"];
  const unsupported = Object.keys(input).find((key) => !allowed.includes(key));
  if (unsupported) {
    return c.json({ error: `Unsupported field: ${unsupported}` }, 400);
  }
  if (
    (input.email !== undefined &&
      (typeof input.email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email))) ||
    (input.name !== undefined &&
      (typeof input.name !== "string" || input.name.trim().length < 2)) ||
    (input.password !== undefined &&
      (typeof input.password !== "string" || input.password.length < 12)) ||
    (input.role !== undefined && !isAuthRole(input.role)) ||
    (input.is_active !== undefined &&
      input.is_active !== true &&
      input.is_active !== false &&
      input.is_active !== 0 &&
      input.is_active !== 1)
  ) {
    return c.json({ error: "Invalid user data." }, 400);
  }
  const id = c.req.param("id");
  if (
    id === c.get("user").id &&
    ((input.role !== undefined && input.role !== "super_admin") ||
      input.is_active === false ||
      input.is_active === 0)
  ) {
    return c.json({ error: "You cannot revoke your own super admin access." }, 409);
  }
  if (!(await preserveActiveSuperAdmin(c.env.DB, id, input.role, input.is_active))) {
    return c.json({ error: "At least one active super admin must remain." }, 409);
  }
  const updates: Record<string, unknown> = {};
  if (input.email !== undefined) updates.email = input.email.trim().toLowerCase();
  if (input.name !== undefined) updates.name = input.name.trim();
  if (input.password !== undefined) updates.password_hash = await hashPassword(input.password);
  if (input.role !== undefined) updates.role = input.role;
  if (input.is_active !== undefined) {
    updates.is_active = input.is_active === true || input.is_active === 1 ? 1 : 0;
  }
  if (Object.keys(updates).length === 0) {
    return c.json({ error: "Provide at least one field to update." }, 400);
  }
  updates.updated_at = new Date().toISOString();
  const fields = Object.keys(updates);
  const result = await c.env.DB.prepare(
    `UPDATE users SET ${fields.map((field) => `${field} = ?`).join(", ")} WHERE id = ?`,
  )
    .bind(...fields.map((field) => updates[field]), id)
    .run();
  if (result.meta.changes === 0) {
    return c.json({ error: "User not found." }, 404);
  }
  await writeAuditLog(c.env, {
    actorId: c.get("user").id,
    action: "UPDATE",
    entityType: "users",
    entityId: id,
    metadata: { fields: fields.filter((field) => field !== "password_hash") },
    request: c.req.raw,
  });
  return c.json({ id, changes: result.meta.changes });
});

adminRoutes.delete("/users/:id", requireRole("super_admin"), async (c) => {
  const id = c.req.param("id");
  if (id === c.get("user").id) {
    return c.json({ error: "You cannot delete your own account." }, 409);
  }
  if (!(await preserveActiveSuperAdmin(c.env.DB, id, "deleted", 0))) {
    return c.json({ error: "At least one active super admin must remain." }, 409);
  }
  const result = await c.env.DB.prepare("DELETE FROM users WHERE id = ?")
    .bind(id)
    .run();
  if (result.meta.changes === 0) {
    return c.json({ error: "User not found." }, 404);
  }
  await writeAuditLog(c.env, {
    actorId: c.get("user").id,
    action: "DELETE",
    entityType: "users",
    entityId: id,
    request: c.req.raw,
  });
  return c.body(null, 204);
});

export default adminRoutes;
