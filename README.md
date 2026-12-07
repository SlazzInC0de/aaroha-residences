<div align="center">

<img src="docs/banner.jpg" alt="AAROHA Residences: interactive 3D real-estate website" width="100%" />

# AAROHA Residences

**An interactive 3D sales website for a luxury twin-tower project in Whitefield, Bengaluru.**
Orbit the towers, pick any floor, open a home's plan, walk through its rooms in 360° and book a site visit that sends a real email.

[**▶ Live site**](https://aaroha-residences.vercel.app) &nbsp;·&nbsp; [**API health**](https://aaroha-api.vercel.app/health) &nbsp;·&nbsp; [Run locally](#-run-it-locally) &nbsp;·&nbsp; [Architecture](#%EF%B8%8F-architecture)

![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs)
![React Three Fiber](https://img.shields.io/badge/React_Three_Fiber-9-e2c48a?style=flat-square&logo=threedotjs&logoColor=black)
![Bun](https://img.shields.io/badge/Bun-1.x-f9f1e1?style=flat-square&logo=bun&logoColor=black)
![Elysia](https://img.shields.io/badge/Elysia-1.4-7c3aed?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=flat-square&logo=vercel)
![Tests](https://img.shields.io/badge/API_tests-6_passing-7fae8a?style=flat-square)
![Security headers](https://img.shields.io/badge/Security_headers-CSP_+_HSTS-7fae8a?style=flat-square)

</div>

---

## ✨ Highlights

| | |
|---|---|
| 🏙️ **Real-time 3D site** | Two 30-level towers, podium with infinity pool, lake, avenue and city, all generated in code. Drag to orbit, scroll to zoom, slow drift when idle. |
| 🎯 **Pick any of 56 floors** | Hover the building or the list. The level glows on the model and the camera flies to it. |
| 🔓 **Floors lift away** | Opening a floor removes everything above it and reveals real room walls, the lift core and the status of each home. |
| 📐 **Blueprint floor plans** | Every room labelled with its size, north arrow, scale bar. Drawn from the same data as the 3D floor. |
| 🛋️ **360° room tour** | Living + Kitchen and Master Bedroom, real-time 3D, so the light follows the day / sunset / night switch. |
| ✉️ **Real email booking** | Bun + Elysia API sends the lead to the sales inbox and a confirmation to the visitor over Gmail SMTP. |
| 🌗 **Day · Sunset · Night** | Sky, sun, shadows, reflections, lit windows, pool and street lights, and the rooms' lamps all change. |
| 📱 **Works on phones** | Bottom-sheet floor picker, tap-to-preview homes, stacked plan view, touch-drag tour. |

---

## 🖼️ Tour of the site

### Three lights, one switch
<img src="docs/light.jpg" alt="The same view in day, sunset and night lighting" width="100%" />

### 1 · Pick a floor
The level under the cursor glows, the camera flies in and a tag offers **View floor plan**. The list on the right shows each floor's four homes as coloured dots.

<img src="docs/level.jpg" alt="Level 18 of Tower Ambar highlighted on the 3D model" width="100%" />

### 2 · Open the floor
Floors above lift away. Hover (or tap) a home for its type, carpet area, bedrooms, bathrooms, balconies, facing, status and price.

<img src="docs/floor_card.jpg" alt="Floor view with a home's details card" width="100%" />

### 3 · Read the plan
<img src="docs/plan.jpg" alt="Blueprint-style apartment plan with key numbers" width="100%" />

### 4 · Walk through the rooms
<img src="docs/tour.jpg" alt="360° tour of the living room at sunset and the bedroom at night" width="100%" />

### 5 · Book a viewing
<img src="docs/booking_done.jpg" alt="Booking form confirmation" width="100%" />

### On a phone
<img src="docs/mobile.jpg" alt="Hero, floor view and plan on a phone" width="100%" />

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph BROWSER["Browser"]
      UI["Next.js 15 page<br/>overlay UI + zustand store"]
      R3F["React Three Fiber scene<br/>towers · floor plate · rooms"]
      DATA[("lib/data.ts<br/>unit types, room plans,<br/>inventory")]
      DATA --> UI
      DATA --> R3F
    end

    UI -- "POST /api/booking (JSON)" --> API

    subgraph VERCEL["Vercel Functions · Bun runtime"]
      API["Elysia API<br/>schema validation · CORS<br/>honeypot · rate limit"]
    end

    API -- "SMTP 465 (TLS)<br/>app password" --> GMAIL["Gmail"]
    GMAIL -- "lead (reply-to visitor)" --> SALES["Sales inbox"]
    GMAIL -- "confirmation" --> VISITOR["Visitor"]
```

```
aaroha-residences/
├── frontend/                 Next.js 15 (App Router) + React Three Fiber
│   └── src/
│       ├── lib/data.ts        single source of truth: towers, unit types, room plans, inventory
│       ├── lib/store.ts       zustand store: step, tower, level, unit, lighting, booking
│       ├── lib/textures.ts    canvas-drawn textures (facade, wood, fabric, art, window view)
│       ├── middleware.ts      per-request CSP nonce
│       ├── components/three/  SiteWorld, Tower, FloorPlate, Landscape, Interior, lighting
│       └── components/ui/     overlay panels, plan drawing, booking form
├── backend/                  Bun + Elysia API
│   └── src/
│       ├── index.ts           routes, validation, CORS, rate limit, security headers
│       ├── server.ts          local / container entry (app.listen)
│       ├── mail.ts            nodemailer SMTP transport + HTML email templates
│       └── booking.test.ts    bun test suite
└── docs/                     README images
```

### 🧠 Decisions worth explaining

- **One data file drives everything.** `lib/data.ts` defines each unit type as room rectangles in metres. The 3D floor view, the SVG plan, the areas in sq ft and the bedroom and bathroom counts all come from it, so the plan and the model can never disagree. Inventory (status and price) comes from a seeded random generator, so every visitor sees the same data.
- **Procedural 3D, nothing to download.** Towers, site, furniture and every texture are built in code. No GLB, HDRI or image files: the page shell is about 110 kB of JS, three.js is code-split and loads after first paint, and the scene is interactive within a couple of seconds on a normal laptop.
- **The 360° tour is real-time 3D, not a photo.** The rooms follow the lighting switch: sunlight and shadows through the glass by day, lamps and city lights at night. The camera stays at eye height and only rotates, like a panorama viewer.
- **Floor picking with one mesh per tower.** The level under the cursor comes from the hit point's height (`floor(y / 3.4 m) + 1`). The facade texture has one row of windows per floor, and its UV repeat is cut when the floors above are lifted, so the opened tower still looks right.
- **Instancing.** Slabs, fins, walls, room floors, trees and city blocks are each a single `InstancedMesh` to keep draw calls low. The pixel ratio drops automatically on slower GPUs.
- **Backend on Vercel, not Render or Railway.** Render's free web services block outbound SMTP ports 25, 465 and 587 (since September 2025), and Railway allows SMTP only on Pro. Vercel runs Elysia on the Bun runtime with no SMTP block, so both apps deploy from this one repo. A `Dockerfile` is included for any other host.
- **Lead first, confirmation second.** If the confirmation fails the visitor still sees success, because the lead already reached the team. If the lead fails, the API returns 502 and the form asks the visitor to retry.

### 🔐 Security

| Layer | What is in place |
|---|---|
| Secrets | App password and all config in environment variables only. `.env` is git-ignored; only `.env.example` files are committed. |
| Headers (site) | Nonce-based `Content-Security-Policy` with `strict-dynamic`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`. |
| Headers (API) | `default-src 'none'` CSP plus the same hardening headers. |
| Input | Elysia `t.Object` schema (email format, phone pattern, field lengths), past dates rejected on the server, all user input HTML-escaped in emails. |
| Abuse | Hidden honeypot field, 5 requests per IP per 10 minutes, CORS limited to the frontend origin. |

---

## 🚀 Run it locally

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

<details>
<summary><b>How to get a Gmail app password</b></summary>

1. Turn on 2-Step Verification on the Google account.
2. Open **Google Account → Security → App passwords** and create one called "AAROHA".
3. Put the 16-character password (without spaces) in `SMTP_PASS`: in `backend/.env` locally, in the host's environment variables in production. Never commit it.

</details>

---

## ⚙️ Environment variables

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
| `ALLOWED_ORIGINS` | **yes in prod** | `https://aaroha-residences.vercel.app` | Comma separated frontend origins allowed by CORS (localhost is always allowed) |
| `PORT` | no | `3001` | Only for `bun run dev` / Docker |

### Frontend (`frontend/.env.local`)

| Name | Required | Example |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | **yes** | `https://aaroha-api.vercel.app` |

---

## ☁️ Deployment (both on Vercel, from this repo)

**Backend**
1. Vercel → Add New Project → import this repo → **Root Directory: `backend`**. Vercel detects Elysia, and `backend/vercel.json` sets `"bunVersion": "1.x"` so it runs on Bun.
2. Add the backend environment variables above.
3. Deploy, then open `https://<api>.vercel.app/health`.

**Frontend**
1. Vercel → Add New Project → same repo → **Root Directory: `frontend`** (framework: Next.js).
2. Add `NEXT_PUBLIC_API_URL=https://<api>.vercel.app`.
3. Deploy, then add the frontend URL to the backend's `ALLOWED_ORIGINS` and redeploy the backend.

The frontend is a standard Next.js app and the backend runs anywhere Bun runs (`bun src/server.ts` or `docker build ./backend`), as long as the host allows outbound SMTP.

---

## 🎨 Assets and credits

Everything visual is made in code for this project, so there are no third-party models or images to license.

| Asset | Source |
| --- | --- |
| Towers, podium, pool, landscape, trees, city blocks | Procedural Three.js geometry (`components/three/*`) |
| Apartment interiors (furniture, lamps, kitchen, bed) | Procedural geometry with drei `RoundedBox` (`components/three/Interior.tsx`) |
| Facade glass and lit windows, wood floor, fabric, wall art, window view | Drawn on HTML canvas at runtime (`lib/textures.ts`) |
| Sky | `Sky` shader from `@react-three/drei` (Preetham model) |
| Reflections | Local `Environment` built from drei `Lightformer`s (no HDRI download) |
| Floor plans | SVG generated from the room data in `lib/data.ts` |
| Fonts | Cormorant Garamond and Manrope (SIL Open Font License) via Fontsource |
| README images | Screenshots of this site |

Libraries: Next.js, React, three.js, @react-three/fiber, @react-three/drei, zustand, Elysia, @elysiajs/cors, nodemailer.

<div align="center">
<sub>The project name, address, prices, RERA number and inventory are invented for this assignment.<br/>Built by <b>Suryansh Verma</b>.</sub>
<br/><br/>
<sub>© 2026 Suryansh Verma. All rights reserved. This code is shared for evaluation only; please ask before reusing it.</sub>
</div>
