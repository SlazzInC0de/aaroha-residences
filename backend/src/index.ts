import { cors } from "@elysiajs/cors";
import { Elysia, t } from "elysia";
import { sendConfirmationEmail, sendLeadEmail } from "./mail";

// ---- Allowed origins (comma separated). Localhost is always allowed for dev.
const origins = (process.env.ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);
const devOrigin = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

// ---- Tiny in-memory rate limit: 5 requests per IP per 10 minutes.
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 5;
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((ts) => now - ts < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > LIMIT;
}

function todayIST() {
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

const BookingBody = t.Object({
  name: t.String({ minLength: 2, maxLength: 80 }),
  email: t.String({ format: "email", maxLength: 120 }),
  phone: t.String({ pattern: "^\\+?[0-9\\s-]{8,16}$" }),
  date: t.String({ pattern: "^\\d{4}-\\d{2}-\\d{2}$" }),
  slot: t.Optional(t.String({ maxLength: 60 })),
  message: t.Optional(t.String({ maxLength: 1000 })),
  unit: t.Optional(t.String({ maxLength: 12 })),
  website: t.Optional(t.String()), // honeypot
});

const app = new Elysia()
  .onRequest(({ set }) => {
    // The API only returns JSON, so it can lock everything down.
    set.headers["content-security-policy"] = "default-src 'none'; frame-ancestors 'none'";
    set.headers["x-content-type-options"] = "nosniff";
    set.headers["x-frame-options"] = "DENY";
    set.headers["referrer-policy"] = "no-referrer";
    set.headers["permissions-policy"] = "camera=(), microphone=(), geolocation=()";
    set.headers["strict-transport-security"] = "max-age=63072000; includeSubDomains; preload";
  })
  .use(
    cors({
      origin: (req) => {
        const o = req.headers.get("origin");
        if (!o) return true;
        return devOrigin.test(o) || origins.includes(o);
      },
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type"],
    }),
  )
  .onError(({ code, error, set }) => {
    if (code === "VALIDATION") {
      set.status = 400;
      return { ok: false, error: "Some details look wrong. Please check the form and try again." };
    }
    if (code === "NOT_FOUND") {
      set.status = 404;
      return { ok: false, error: "Not found" };
    }
    console.error("[api] unhandled", error);
    set.status = 500;
    return { ok: false, error: "Something went wrong on our side." };
  })
  .get("/", () => ({ name: "AAROHA booking API", ok: true }))
  .get("/health", () => ({ ok: true, time: new Date().toISOString() }))
  .post(
    "/api/booking",
    async ({ body, request, set, server }) => {
      // Bots fill the hidden field. Pretend it worked and send nothing.
      if (body.website) return { ok: true };

      const ip =
        request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
        request.headers.get("x-real-ip") ||
        server?.requestIP(request)?.address ||
        "unknown";
      if (limited(ip)) {
        set.status = 429;
        return { ok: false, error: "Too many requests. Please try again in a few minutes." };
      }
      if (body.date < todayIST()) {
        set.status = 400;
        return { ok: false, error: "Please choose a date in the future." };
      }

      const booking = {
        name: body.name.trim(),
        email: body.email.trim(),
        phone: body.phone.trim(),
        date: body.date,
        slot: body.slot?.trim(),
        message: body.message?.trim(),
        unit: body.unit?.trim(),
      };

      try {
        await sendLeadEmail(booking);
      } catch (err) {
        console.error("[api] lead email failed", err);
        set.status = 502;
        return { ok: false, error: "We could not send your request right now. Please try again shortly." };
      }

      let confirmationSent = false;
      if (process.env.SEND_CONFIRMATION !== "false") {
        try {
          await sendConfirmationEmail(booking);
          confirmationSent = true;
        } catch (err) {
          // The lead reached the team, so the visitor still gets a success.
          console.error("[api] confirmation email failed", err);
        }
      }
      return { ok: true, confirmationSent };
    },
    { body: BookingBody },
  );

export type App = typeof app;
export default app;
