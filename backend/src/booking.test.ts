import { beforeAll, describe, expect, it } from "bun:test";

let app: typeof import("./index").default;

beforeAll(async () => {
  process.env.MAIL_TRANSPORT = "json";
  process.env.SMTP_USER = "test@example.com";
  app = (await import("./index")).default;
});

const future = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
const good = { name: "Asha Rao", email: "asha@example.com", phone: "+91 98450 12345", date: future, slot: "Morning", unit: "A-1203" };

function post(body: unknown, ip = "1.1.1.1") {
  return app.handle(
    new Request("http://localhost/api/booking", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": ip, origin: "http://localhost:3000" },
      body: JSON.stringify(body),
    }),
  );
}

describe("POST /api/booking", () => {
  it("accepts a valid booking", async () => {
    const res = await post(good);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, confirmationSent: true });
  });
  it("rejects a bad email", async () => {
    const res = await post({ ...good, email: "nope" }, "2.2.2.2");
    expect(res.status).toBe(400);
  });
  it("rejects a past date", async () => {
    const res = await post({ ...good, date: "2020-01-01" }, "3.3.3.3");
    expect(res.status).toBe(400);
  });
  it("silently drops honeypot hits", async () => {
    const res = await post({ ...good, website: "spam.io" }, "4.4.4.4");
    expect(res.status).toBe(200);
  });
  it("rate limits after 5 requests", async () => {
    let last = 0;
    for (let i = 0; i < 6; i++) last = (await post(good, "5.5.5.5")).status;
    expect(last).toBe(429);
  });
  it("blocks unknown origins via CORS", async () => {
    const res = await app.handle(
      new Request("http://localhost/api/booking", { method: "OPTIONS", headers: { origin: "https://evil.example", "access-control-request-method": "POST" } }),
    );
    expect(res.headers.get("access-control-allow-origin")).not.toBe("https://evil.example");
  });
});
