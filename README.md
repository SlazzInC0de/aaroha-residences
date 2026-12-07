# AAROHA Residences

An interactive 3D sales website for **AAROHA Residences**, a fictional pair of 30-level residential towers by Varthur lake in Whitefield, Bengaluru.

Visitors can orbit the site in 3D, pick any floor of either tower, open the floor to see its four homes, read a detailed plan of each home, walk through a 360° tour of two rooms and book a site visit. Booking a visit sends a real email through a Bun + Elysia backend over SMTP.

**Live site:** https://aaroha-residences.vercel.app  
**API:** https://aaroha-api.vercel.app (`GET /health`)

---

## What it does

| Step | What the visitor sees |
| --- | --- |
| **3D hero** | Two towers on a landscaped podium with an infinity pool, lake, tree-lined road and city around them. Drag to orbit, scroll to zoom. The camera drifts slowly when idle. Project name, tagline, menu (About, Contact) and a **Book a viewing** button. |
| **Floor picker** | Hover the building or the list on the right. The level under the cursor glows on the model, with a tag that follows it. Clicking locks the level, flies the camera to it and shows **Level 12 / Tower Ambar / 3 of 4 homes available** with a **View floor plan** button. Each row in the list shows the four homes as coloured dots (available, reserved, sold). |
| **Floor view** | The floors above are lifted away and the chosen floor opens up in place: real room walls, room floors coloured by use, the lift core and a status tint per home. Hover (or tap on touch screens) a home to get a card with type, carpet area, bedrooms, bathrooms, balconies, facing, status and price. |
| **Apartment plan** | A blueprint-style SVG floor plan: every room labelled with its size, overall dimensions, glazing on the outer faces, a north arrow that matches the home's real orientation and a scale bar. Key numbers and **Book a viewing** sit beside it. |
| **360° room tour** | Living + Kitchen and Master Bedroom, switchable with tabs. Drag to look all the way around. |
| **Book a viewing** | Name, email, phone, preferred date, time of day and message. The chosen home is attached to the request. The sales inbox gets the lead and the visitor gets an automatic confirmation email. |

**Extras from the "nice to have" list, all done:**

- Day / Sunset / Night switch. It changes the sky, sun, fog, reflections, lit windows on the towers, pool and street lights, and it also changes the light inside the 360° rooms and the view out of their windows.
- Smooth camera moves between every step (hero → floor → floor view → home).
- Loading screen, mobile layout (bottom sheets, touch tap-to-preview), adaptive pixel ratio that drops resolution on slow GPUs.
- Automatic confirmation email to the visitor.

---

## Architecture

```
aaroha-residences/
├── frontend/          Next.js 15 (App Router) + React Three Fiber
│   └── src/
│       ├── lib/data.ts        single source of truth: towers, unit types, room plans, inventory
│       ├── lib/store.ts       zustand store: step, tower, level, unit, lighting, booking
│       ├── lib/textures.ts    canvas-drawn textures (facade, wood, fabric, art, window view)
│       ├── components/three/  SiteWorld, Tower, FloorPlate, Landscape, Interior, lighting
│       └── components/ui/     overlay panels, plan drawing, booking form
└── backend/           Bun + Elysia API
    └── src/
        ├── index.ts           routes, validation, CORS, rate limit (exported for Vercel)
        ├── server.ts          local / container entry (app.listen)
        ├── mail.ts            nodemailer SMTP transport + HTML email templates
        └── booking.test.ts    bun test suite
```

```
Browser ──► Next.js (Vercel) ── POST /api/booking (JSON) ──► Elysia on Bun (Vercel Functions)
                                                              │  validate (t.Object schema)
                                                              │  honeypot + rate limit + date check
                                                              └─► nodemailer ─ SMTP 465 ─► Gmail
                                                                   ├─ lead email to SALES_INBOX (reply-to = visitor)
                                                                   └─ confirmation email to visitor
```

### Decisions worth explaining

- **One data file drives everything.** `lib/data.ts` defines each unit type as a list of room rectangles in metres. The 3D floor view, the SVG plan, the areas (sq ft), bedroom and bathroom counts all come from that one definition, so the plan and the 3D model can never disagree. Inventory (status and price per home) is generated with a seeded random generator so every visitor sees the same data.
- **Procedural 3D, no heavy downloads.** The towers, site, furniture and all textures are built in code. There are no GLB, HDRI or image files to download: the page shell is about 110 kB of JS, the 3D bundle (three.js) is code-split and loads after first paint, and the scene is interactive within a couple of seconds on a normal laptop. Lit windows, the wood floor, fabrics, the art and the view out of the windows are drawn on `<canvas>` at runtime.
- **The 360° tour is real-time 3D, not a photo panorama.** That lets the rooms follow the Day / Sunset / Night switch (sunlight and shadows through the glazing in the day, lamps and city lights at night). The camera sits at eye height and only rotates, which behaves like a panorama viewer.
- **Floor picking without 28 hit boxes per tower.** Each tower body is one mesh; the level under the cursor is worked out from the hit point's height (`floor(y / 3.4 m) + 1`). The facade texture holds one row of windows per floor and its UV repeat is cut down when the floors above are lifted away, so the opened tower still looks right.
- **Instancing.** Slabs, fins, walls, room floors, trees and city blocks are each one `InstancedMesh`, which keeps draw calls low.
- **Backend on Vercel, not Render or Railway.** Render's free web services block outbound SMTP ports 25, 465 and 587 (since September 2025), and Railway only allows SMTP on its Pro plan. Vercel runs Elysia on the Bun runtime with no SMTP block, so both apps deploy from this one repo to Vercel. A `Dockerfile` is included for any container host as well.
- **Spam and abuse.** Hidden honeypot field, 5 requests per IP per 10 minutes, strict schema validation (email format, phone pattern, field lengths), past dates rejected on the server, user input HTML-escaped in emails, CORS limited to the frontend origin.
- **Lead first, confirmation second.** If the confirmation email fails the visitor still sees success, because the lead already reached the sales inbox. If the lead email fails the API returns 502 and the form shows a retry message.

---

## Run it locally

Requirements: Node 20+, Bun 1.2+.

```bash
# 1. Backend
cd backend
bun install
cp .env.example .env        # fill in SMTP_USER / SMTP_PASS (see below)
bun run dev                 # http://localhost:3001
bun test                    # 6 tests, uses a fake mail transport

# 2. Frontend (new terminal)
cd frontend
npm install
cp .env.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:3001
npm run dev                 # http://localhost:3000
```

### Gmail app password

1. Turn on 2-Step Verification on the Google account.
2. Open **Google Account → Security → App passwords**, create one called "AAROHA".
3. Put the 16-character password in `SMTP_PASS` (in `.env` locally, in the host's environment variables in production). Never commit it.

---

## Environment variables

### Backend (`backend/.env`)

| Name | Required | Example | What it does |
| --- | --- | --- | --- |
| `SMTP_HOST` | no | `smtp.gmail.com` | SMTP server |
| `SMTP_PORT` | no | `465` | 465 uses TLS, 587 uses STARTTLS |
| `SMTP_USER` | **yes** | `you@gmail.com` | SMTP login and the "from" address |
| `SMTP_PASS` | **yes** | 16-char app password | SMTP password |
| `MAIL_FROM_NAME` | no | `AAROHA Residences` | Display name on outgoing mail |
| `SALES_INBOX` | no | `you@gmail.com` | Where leads go (defaults to `SMTP_USER`) |
| `SEND_CONFIRMATION` | no | `true` | Set `false` to skip the visitor confirmation |
| `ALLOWED_ORIGINS` | **yes in prod** | `https://aaroha.vercel.app` | Comma separated frontend origins allowed by CORS (localhost is always allowed) |
| `PORT` | no | `3001` | Only for `bun run dev` / Docker |

### Frontend (`frontend/.env.local`)

| Name | Required | Example |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | **yes** | `https://aaroha-api.vercel.app` |

---

## Deployment (both on Vercel, from this repo)

**Backend**

1. Vercel → Add New Project → import this repo → **Root Directory: `backend`**. Vercel detects Elysia; `backend/vercel.json` sets `"bunVersion": "1.x"` so it runs on Bun.
2. Add the backend environment variables above (`SMTP_USER`, `SMTP_PASS`, `SALES_INBOX`, `ALLOWED_ORIGINS`, ...).
3. Deploy, then check `https://<api>.vercel.app/health`.

**Frontend**

1. Vercel → Add New Project → same repo → **Root Directory: `frontend`** (framework: Next.js).
2. Add `NEXT_PUBLIC_API_URL=https://<api>.vercel.app`.
3. Deploy. Then put the frontend URL into the backend's `ALLOWED_ORIGINS` and redeploy the backend.

Any other host works too: the frontend is a standard Next.js app, and the backend runs anywhere Bun runs (`bun src/server.ts`, or `docker build ./backend`) as long as the host allows outbound SMTP.

---

## Assets and credits

Everything visual is made in code for this project, so there are no third-party models or images to license.

| Asset | Source |
| --- | --- |
| Towers, podium, pool, landscape, trees, city blocks | Procedural Three.js geometry (`components/three/*`) |
| Apartment interiors (furniture, lamps, kitchen, bed) | Procedural geometry with drei `RoundedBox` (`components/three/Interior.tsx`) |
| Facade glass + lit windows, wood floor, fabric, wall art, window view | Drawn on HTML canvas at runtime (`lib/textures.ts`) |
| Sky | `Sky` shader from `@react-three/drei` (Preetham model) |
| Reflections | Local `Environment` built from drei `Lightformer`s (no HDRI download) |
| Floor plans | SVG generated from the room data in `lib/data.ts` |
| Fonts | Cormorant Garamond and Manrope (SIL Open Font License) via Fontsource |

Libraries: Next.js, React, three.js, @react-three/fiber, @react-three/drei, zustand, Elysia, @elysiajs/cors, nodemailer.

The project name, address, prices, RERA number and inventory are invented for this assignment.
