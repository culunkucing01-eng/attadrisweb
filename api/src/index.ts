import { Hono } from "hono";
import { cors } from "hono/cors";
import type { AppEnv } from "./types";
import adminRoutes from "./routes/admin";
import authRoutes from "./routes/auth";
import publicRoutes from "./routes/public";

const app = new Hono<AppEnv>();

app.use(
  "*",
  cors({
    origin: (origin, c) => {
      const configuredOrigins = (c.env.WEB_ORIGIN ?? "")
        .split(",")
        .map((value: string) => value.trim())
        .filter(Boolean);
      if (configuredOrigins.includes(origin)) {
        return origin;
      }

      const requestHost = new URL(c.req.url).hostname;
      const localRequest =
        requestHost === "localhost" || requestHost === "127.0.0.1";
      const localOrigin =
        origin.startsWith("http://localhost:") ||
        origin.startsWith("http://127.0.0.1:");
      return localRequest && localOrigin ? origin : null;
    },
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400,
  }),
);

app.get("/health", (c) => c.json({ status: "ok" }));
app.route("/auth", authRoutes);
app.route("/", publicRoutes);
app.route("/admin", adminRoutes);

export default app;
