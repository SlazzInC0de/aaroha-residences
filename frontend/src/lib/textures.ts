"use client";
// Procedural textures drawn on <canvas>. No image downloads needed, so the
// scene loads fast and every texture can react to the lighting mode.
import * as THREE from "three";
import { FIRST_RES_LEVEL, TOP_LEVEL } from "./data";
import type { Lighting } from "./store";

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}

const FLOORS = TOP_LEVEL - FIRST_RES_LEVEL + 1;
const ROW = 32;

/** Glass facade for a whole tower: one row of windows per floor. */
export function facadeTextures(seed: number) {
  const W = 1024;
  const H = FLOORS * ROW;
  const rand = seeded(seed);
  const cols = 24;
  const colW = W / cols;

  const base = canvas(W, H);
  const grad = base.g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#6f8496");
  grad.addColorStop(0.5, "#3c4a58");
  grad.addColorStop(1, "#2a333d");
  base.g.fillStyle = grad;
  base.g.fillRect(0, 0, W, H);

  const emis = canvas(W, H);
  emis.g.fillStyle = "#000";
  emis.g.fillRect(0, 0, W, H);

  for (let row = 0; row < FLOORS; row++) {
    const y = row * ROW;
    for (let col = 0; col < cols; col++) {
      const x = col * colW;
      // Slight per-pane tint so the glass does not look flat.
      base.g.fillStyle = `rgba(255,255,255,${0.02 + rand() * 0.05})`;
      base.g.fillRect(x + 2, y + 4, colW - 4, ROW - 6);
      const r = rand();
      if (r < 0.42) {
        const warm = r < 0.08 ? "#ffd9a0" : r < 0.3 ? "#f6b866" : "#c98a4a";
        emis.g.fillStyle = warm;
        emis.g.globalAlpha = 0.55 + rand() * 0.45;
        emis.g.fillRect(x + 3, y + 6, colW - 6, ROW - 9);
        emis.g.globalAlpha = 1;
      }
    }
    // Spandrel band (floor edge) at the top of each row.
    base.g.fillStyle = "rgba(20,24,28,0.9)";
    base.g.fillRect(0, y, W, 4);
  }
  // Mullions.
  base.g.fillStyle = "rgba(18,22,26,0.95)";
  for (let col = 0; col <= cols; col++) base.g.fillRect(col * colW - 1, 0, 2, H);

  const map = new THREE.CanvasTexture(base.c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const emissiveMap = new THREE.CanvasTexture(emis.c);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

/** Wood plank floor. */
export function woodTexture(tone: "oak" | "walnut" = "oak") {
  const { c, g } = canvas(1024, 1024);
  const rand = seeded(tone === "oak" ? 7 : 11);
  const baseCol = tone === "oak" ? [176, 137, 98] : [110, 78, 56];
  const plankH = 64;
  for (let y = 0; y < 1024; y += plankH) {
    let x = -Math.floor(rand() * 400);
    while (x < 1024) {
      const len = 300 + rand() * 400;
      const v = (rand() - 0.5) * 30;
      g.fillStyle = `rgb(${baseCol[0] + v},${baseCol[1] + v * 0.8},${baseCol[2] + v * 0.6})`;
      g.fillRect(x, y, len, plankH);
      // Grain.
      for (let i = 0; i < 14; i++) {
        g.strokeStyle = `rgba(60,35,20,${0.05 + rand() * 0.08})`;
        g.lineWidth = 1 + rand() * 1.5;
        g.beginPath();
        const gy = y + rand() * plankH;
        g.moveTo(x, gy);
        g.bezierCurveTo(x + len * 0.3, gy + (rand() - 0.5) * 8, x + len * 0.7, gy + (rand() - 0.5) * 8, x + len, gy);
        g.stroke();
      }
      g.fillStyle = "rgba(40,25,15,0.55)";
      g.fillRect(x, y, 2, plankH);
      x += len;
    }
    g.fillStyle = "rgba(40,25,15,0.5)";
    g.fillRect(0, y, 1024, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Abstract art print for the walls. */
export function artTexture(seed: number, palette: string[]) {
  const { c, g } = canvas(512, 640);
  const rand = seeded(seed);
  g.fillStyle = palette[0];
  g.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 7; i++) {
    g.fillStyle = palette[1 + (i % (palette.length - 1))];
    g.globalAlpha = 0.75 + rand() * 0.25;
    g.beginPath();
    if (rand() > 0.5) {
      g.arc(80 + rand() * 350, 80 + rand() * 480, 40 + rand() * 120, 0, Math.PI * (1 + rand()));
    } else {
      g.rect(rand() * 400, rand() * 520, 60 + rand() * 200, 20 + rand() * 120);
    }
    g.fill();
  }
  g.globalAlpha = 1;
  g.strokeStyle = "rgba(30,25,20,0.8)";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(40, 560);
  g.bezierCurveTo(180, 420, 300, 640, 470, 470);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The view outside the apartment windows: sky, lake, distant city. */
export function viewTexture(lighting: Lighting) {
  const W = 2048;
  const H = 1024;
  const { c, g } = canvas(W, H);
  const rand = seeded(99);
  const skies: Record<Lighting, [string, string, string]> = {
    day: ["#7fb2e0", "#b9d6ee", "#e8eef0"],
    sunset: ["#3b4a78", "#e98a5a", "#ffd2a0"],
    night: ["#05070d", "#0c1222", "#1a2238"],
  };
  const [top, mid, hor] = skies[lighting];
  const sky = g.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, top);
  sky.addColorStop(0.7, mid);
  sky.addColorStop(1, hor);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);

  if (lighting === "night") {
    for (let i = 0; i < 300; i++) {
      g.fillStyle = `rgba(255,255,255,${rand() * 0.8})`;
      g.fillRect(rand() * W, rand() * H * 0.5, 1.5, 1.5);
    }
  }
  if (lighting === "sunset") {
    const sun = g.createRadialGradient(W * 0.7, H * 0.58, 4, W * 0.7, H * 0.58, 260);
    sun.addColorStop(0, "rgba(255,240,200,1)");
    sun.addColorStop(0.15, "rgba(255,190,120,0.8)");
    sun.addColorStop(1, "rgba(255,150,90,0)");
    g.fillStyle = sun;
    g.fillRect(0, 0, W, H);
  }

  // Distant skyline.
  const horizon = H * 0.62;
  const cityCol = lighting === "night" ? "#0d1018" : lighting === "sunset" ? "#5b4150" : "#8c98a6";
  let x = 0;
  while (x < W) {
    const bw = 30 + rand() * 90;
    const bh = 20 + rand() * (rand() > 0.85 ? 220 : 110);
    g.fillStyle = cityCol;
    g.globalAlpha = lighting === "day" ? 0.75 + rand() * 0.25 : 1;
    g.fillRect(x, horizon - bh, bw, bh);
    g.globalAlpha = 1;
    {
      for (let wy = horizon - bh + 6; wy < horizon - 4; wy += 9) {
        for (let wx = x + 4; wx < x + bw - 4; wx += 8) {
          if (lighting === "day") {
            g.fillStyle = `rgba(40,55,70,${0.25 + rand() * 0.25})`;
            g.fillRect(wx, wy, 4, 5);
          } else if (rand() < (lighting === "night" ? 0.35 : 0.12)) {
            g.fillStyle = `rgba(255,${190 + rand() * 50},${120 + rand() * 60},${0.5 + rand() * 0.5})`;
            g.fillRect(wx, wy, 3, 4);
          }
        }
      }
    }
    x += bw + rand() * 12;
  }
  // Lake and trees.
  const lake = g.createLinearGradient(0, horizon, 0, H);
  const lakeCols: Record<Lighting, [string, string]> = {
    day: ["#6f93a8", "#3e5f6e"],
    sunset: ["#c98466", "#4a3a4a"],
    night: ["#121a2a", "#06080e"],
  };
  lake.addColorStop(0, lakeCols[lighting][0]);
  lake.addColorStop(1, lakeCols[lighting][1]);
  g.fillStyle = lake;
  g.fillRect(0, horizon, W, H - horizon);
  g.fillStyle = lighting === "night" ? "#070a0c" : lighting === "sunset" ? "#2d2a2a" : "#3f5a3a";
  for (let i = 0; i < 260; i++) {
    const tx = rand() * W;
    const ty = horizon + 40 + rand() * 300;
    const tr = 10 + rand() * 36;
    g.beginPath();
    g.arc(tx, ty, tr, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Soft fabric weave used for sofas, rugs and bedding. */
export function fabricTexture(color: string, seed = 3) {
  const { c, g } = canvas(256, 256);
  const rand = seeded(seed);
  g.fillStyle = color;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)";
    g.fillRect(rand() * 256, rand() * 256, 2, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
