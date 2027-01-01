import { Hono } from "hono";
import type { AppEnv } from "../types";
import {
  fileMatchesDeclaredType,
  MEDIA_STORAGE_UNAVAILABLE,
} from "../utils/media";

const publicRoutes = new Hono<AppEnv>();
const PUBLIC_CACHE = "public, max-age=60, stale-while-revalidate=300";
const PAGE_SIZE_DEFAULT = 20;
const PAGE_SIZE_MAX = 100;
const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const DOCUMENT_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

interface DocumentFile {
  field: "doc_photo" | "doc_kk" | "doc_akta";
  file: File;
  key: string;
}

function cachePublic(c: { header: (name: string, value: string) => void }): void {
  c.header("Cache-Control", PUBLIC_CACHE);
}

function paginationFrom(url: URL): { page: number; limit: number; offset: number } {
  const parsedPage = Number.parseInt(url.searchParams.get("page") ?? "1", 10);
  const parsedLimit = Number.parseInt(
    url.searchParams.get("limit") ?? String(PAGE_SIZE_DEFAULT),
    10,
  );
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const limit =
    Number.isFinite(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, PAGE_SIZE_MAX)
      : PAGE_SIZE_DEFAULT;
  return { page, limit, offset: (page - 1) * limit };
}

function formString(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isFile(value: string | File | null): value is File {
  return value !== null && typeof value !== "string";
}

function makeDocumentKey(registrationId: string, field: string, mimeType: string): string {
  const extension = DOCUMENT_TYPES[mimeType];
  return `psb/${registrationId}/${field}.${extension}`;
}

publicRoutes.get("/home", async (c) => {
  cachePublic(c);
  const now = new Date().toISOString();
  const [announcements, posts, programs, teachers, testimonials, settings] = await Promise.all([
    c.env.DB.prepare(
      `SELECT id, title, content, starts_at, ends_at, created_at
       FROM announcements
       WHERE is_published = 1
         AND (starts_at IS NULL OR starts_at <= ?)
         AND (ends_at IS NULL OR ends_at >= ?)
       ORDER BY created_at DESC LIMIT 10`,
    )
      .bind(now, now)
      .all(),
    c.env.DB.prepare(
      `SELECT id, slug, title, excerpt, type, cover_image_key, published_at
       FROM posts WHERE status = 'published'
       ORDER BY published_at DESC LIMIT 6`,
    ).all(),
    c.env.DB.prepare(
      `SELECT id, slug, title, description, image_key
       FROM programs WHERE is_published = 1 ORDER BY sort_order, title LIMIT 8`,
    ).all(),
    c.env.DB.prepare(
      `SELECT id, name, title, biography, photo_key
       FROM teachers WHERE is_published = 1 ORDER BY sort_order, name LIMIT 8`,
    ).all(),
    c.env.DB.prepare(
      `SELECT id, name, relationship, quote, photo_key
       FROM testimonials WHERE is_published = 1 ORDER BY sort_order, created_at DESC LIMIT 6`,
    ).all(),
    c.env.DB.prepare(
      `SELECT key, value FROM site_settings
       WHERE key IN ('whatsapp_psb', 'whatsapp_humas')`,
    ).all<{ key: string; value: string }>(),
  ]);
  return c.json({
    announcements: announcements.results,
    posts: posts.results,
    programs: programs.results,
    teachers: teachers.results,
    testimonials: testimonials.results,
    contacts: Object.fromEntries(settings.results.map(({ key, value }) => [key, value])),
  });
});

publicRoutes.get("/posts", async (c) => {
  cachePublic(c);
  const { page, limit, offset } = paginationFrom(new URL(c.req.url));
  const type = c.req.query("type");
  const search = (c.req.query("q") ?? "").trim();
  if (type && !["berita", "kajian", "artikel"].includes(type)) {
    return c.json({ error: "Unsupported post type." }, 400);
  }
  if (search.length > 100) {
    return c.json({ error: "Search query must be 100 characters or fewer." }, 400);
  }
  const conditions = ["status = 'published'"];
  const filterValues: string[] = [];
  if (type) {
    conditions.push("type = ?");
    filterValues.push(type);
  }
  if (search) {
    conditions.push(
      `(instr(lower(title), lower(?)) > 0
        OR instr(lower(COALESCE(excerpt, '')), lower(?)) > 0
        OR instr(lower(content), lower(?)) > 0)`,
    );
    filterValues.push(search, search, search);
  }
  const where = `WHERE ${conditions.join(" AND ")}`;
  const countQuery = c.env.DB.prepare(
    `SELECT COUNT(*) AS total FROM posts ${where}`,
  );
  const listQuery = c.env.DB.prepare(
    `SELECT id, slug, title, excerpt, content, type, cover_image_key, published_at
     FROM posts ${where}
     ORDER BY published_at DESC LIMIT ? OFFSET ?`,
  );
  const [count, rows] = await Promise.all([
    countQuery.bind(...filterValues).first<{ total: number }>(),
    listQuery.bind(...filterValues, limit, offset).all(),
  ]);
  return c.json({
    data: rows.results,
    pagination: { page, limit, total: count?.total ?? 0 },
  });
});

publicRoutes.get("/posts/:slug", async (c) => {
  cachePublic(c);
  const post = await c.env.DB.prepare(
    `SELECT id, slug, title, excerpt, content, type, cover_image_key, published_at
     FROM posts WHERE slug = ? AND status = 'published' LIMIT 1`,
  )
    .bind(c.req.param("slug"))
    .first();
  if (!post) {
    return c.json({ error: "Post not found." }, 404);
  }
  return c.json({ data: post });
});

publicRoutes.get("/programs", async (c) => {
  cachePublic(c);
  const rows = await c.env.DB.prepare(
    `SELECT id, slug, title, description, image_key, curriculum, daily_schedule_json
     FROM programs WHERE is_published = 1 ORDER BY sort_order, title`,
  ).all();
  return c.json({ data: rows.results });
});

publicRoutes.get("/programs/:slug", async (c) => {
  cachePublic(c);
  const program = await c.env.DB.prepare(
    `SELECT id, slug, title, description, image_key, curriculum, daily_schedule_json
     FROM programs WHERE slug = ? AND is_published = 1 LIMIT 1`,
  )
    .bind(c.req.param("slug"))
    .first();
  if (!program) {
    return c.json({ error: "Program not found." }, 404);
  }
  return c.json({ data: program });
});

publicRoutes.get("/teachers", async (c) => {
  cachePublic(c);
  const rows = await c.env.DB.prepare(
    `SELECT id, name, title, biography, photo_key
     FROM teachers WHERE is_published = 1 ORDER BY sort_order, name`,
  ).all();
  return c.json({ data: rows.results });
});

publicRoutes.get("/gallery", async (c) => {
  cachePublic(c);
  const { page, limit, offset } = paginationFrom(new URL(c.req.url));
  const [count, rows] = await Promise.all([
    c.env.DB.prepare(
      "SELECT COUNT(*) AS total FROM gallery_items WHERE is_published = 1",
    ).first<{ total: number }>(),
    c.env.DB.prepare(
      `SELECT id, title, description, image_key, alt_text, category, sort_order,
              media_type, video_url
       FROM gallery_items WHERE is_published = 1
       ORDER BY sort_order, created_at DESC LIMIT ? OFFSET ?`,
    )
      .bind(limit, offset)
      .all(),
  ]);
  return c.json({
    data: rows.results,
    pagination: { page, limit, total: count?.total ?? 0 },
  });
});

publicRoutes.get("/psb/waves", async (c) => {
  cachePublic(c);
  const now = new Date().toISOString();
  const rows = await c.env.DB.prepare(
    `SELECT id, name, academic_year, registration_starts_at, registration_ends_at
     FROM psb_waves
     WHERE status = 'open' AND registration_starts_at <= ? AND registration_ends_at >= ?
     ORDER BY registration_starts_at`,
  )
    .bind(now, now)
    .all();
  return c.json({ data: rows.results });
});

publicRoutes.get("/media/*", async (c) => {
  const key = c.req.param("*");
  if (
    !key ||
    !key.startsWith("media/") ||
    key.split("/").some((part) => part === "..")
  ) {
    return c.json({ error: "Media not found." }, 404);
  }
  if (!c.env.MEDIA_BUCKET) {
    return c.json({ error: MEDIA_STORAGE_UNAVAILABLE }, 503);
  }
  const object = await c.env.MEDIA_BUCKET.get(key);
  if (!object) {
    return c.json({ error: "Media not found." }, 404);
  }
  const contentType = object.httpMetadata?.contentType;
  if (!contentType || !["image/jpeg", "image/png", "image/webp"].includes(contentType)) {
    return c.json({ error: "Unsupported public media type." }, 415);
  }
  return c.body(object.body, 200, {
    "Cache-Control": "public, max-age=3600",
    "Content-Disposition": "inline",
    "Content-Type": contentType,
    "X-Content-Type-Options": "nosniff",
  });
});

publicRoutes.get("/faqs", async (c) => {
  cachePublic(c);
  const rows = await c.env.DB.prepare(
    `SELECT id, question, answer, category, sort_order
     FROM faqs WHERE is_published = 1 ORDER BY sort_order, question`,
  ).all();
  return c.json({ data: rows.results });
});

publicRoutes.post("/psb/register", async (c) => {
  if (!c.env.MEDIA_BUCKET) {
    return c.json({ error: MEDIA_STORAGE_UNAVAILABLE }, 503);
  }

  let form: FormData;
  try {
    form = await c.req.raw.formData();
  } catch {
    return c.json({ error: "Expected multipart form data." }, 400);
  }

  const waveId = formString(form, "wave_id");
  const applicantName = formString(form, "applicant_name");
  const guardianName = formString(form, "guardian_name");
  const guardianPhone = formString(form, "guardian_phone");
  const address = formString(form, "address");
  const birthDate = formString(form, "applicant_birth_date");
  const gender = formString(form, "applicant_gender");
  if (
    !waveId ||
    applicantName.length < 2 ||
    guardianName.length < 2 ||
    guardianPhone.length < 6 ||
    address.length < 5 ||
    (gender !== "" && gender !== "male" && gender !== "female") ||
    (birthDate !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(birthDate))
  ) {
    return c.json({ error: "One or more registration fields are invalid." }, 400);
  }

  const wave = await c.env.DB.prepare(
    `SELECT id FROM psb_waves
     WHERE id = ? AND status = 'open'
       AND registration_starts_at <= ? AND registration_ends_at >= ?
     LIMIT 1`,
  )
    .bind(waveId, new Date().toISOString(), new Date().toISOString())
    .first<{ id: string }>();
  if (!wave) {
    return c.json({ error: "The selected registration wave is not open." }, 409);
  }

  const fileFields = ["doc_photo", "doc_kk", "doc_akta"] as const;
  const documents: DocumentFile[] = [];
  for (const field of fileFields) {
    const value = form.get(field);
    if (!isFile(value) || value.size === 0 || value.size > MAX_DOCUMENT_BYTES) {
      return c.json(
        { error: `${field} is required and must be no larger than 5 MB.` },
        400,
      );
    }
    if (!(value.type in DOCUMENT_TYPES)) {
      return c.json({ error: `${field} must be a JPEG, PNG, WebP, or PDF file.` }, 400);
    }
    if (!(await fileMatchesDeclaredType(value))) {
      return c.json({ error: `${field} content does not match its file type.` }, 400);
    }
  }

  const registrationId = crypto.randomUUID();
  for (const field of fileFields) {
    const file = form.get(field);
    if (isFile(file)) {
      documents.push({
        field,
        file,
        key: makeDocumentKey(registrationId, field, file.type),
      });
    }
  }

  const year = new Date().getFullYear();
  const sequence = await c.env.DB.prepare(
    `INSERT INTO psb_registration_sequences (year, last_number) VALUES (?, 1)
     ON CONFLICT(year) DO UPDATE SET last_number = last_number + 1
       WHERE last_number < 9999
     RETURNING last_number`,
  )
    .bind(year)
    .first<{ last_number: number }>();
  if (!sequence) {
    return c.json({ error: "Registration quota for this year has been reached." }, 409);
  }
  const registrationNo = `PSB-${year}-${String(sequence.last_number).padStart(4, "0")}`;
  const uploadedKeys: string[] = [];

  try {
    for (const document of documents) {
      await c.env.MEDIA_BUCKET.put(document.key, document.file.stream(), {
        httpMetadata: {
          contentType: document.file.type,
          contentDisposition: "attachment",
        },
      });
      uploadedKeys.push(document.key);
    }

    await c.env.DB.prepare(
      `INSERT INTO psb_registrations
        (id, wave_id, registration_number, applicant_name, applicant_birth_date,
         applicant_gender, guardian_name, guardian_phone, address,
         doc_photo_key, doc_kk_key, doc_akta_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        registrationId,
        waveId,
        registrationNo,
        applicantName,
        birthDate || null,
        gender || null,
        guardianName,
        guardianPhone,
        address,
        documents.find((document) => document.field === "doc_photo")?.key,
        documents.find((document) => document.field === "doc_kk")?.key,
        documents.find((document) => document.field === "doc_akta")?.key,
      )
      .run();
  } catch (error) {
    if (uploadedKeys.length > 0) {
      await c.env.MEDIA_BUCKET.delete(uploadedKeys);
    }
    throw error;
  }

  return c.json(
    { id: registrationId, registration_no: registrationNo, status: "submitted" },
    201,
  );
});

export default publicRoutes;
