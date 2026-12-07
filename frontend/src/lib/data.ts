// All project data lives here. The 3D floor view, the apartment plans and the
// inventory list are all generated from this one file, so they always agree.

export const PROJECT = {
  name: "AAROHA",
  fullName: "AAROHA Residences",
  tagline: "Two towers above the Varthur lake, built around light.",
  location: "Whitefield, Bengaluru",
  possession: "December 2029",
  rera: "PRM/KA/RERA/0000/000000 (demo)",
};

/** Height of one storey in metres. */
export const FLOOR_H = 3.4;
/** Levels 1 and 2 are the podium (lobby, clubhouse). Homes start at level 3. */
export const FIRST_RES_LEVEL = 3;
export const TOP_LEVEL = 30;
/** Tower footprint in metres (x by z). */
export const TOWER_W = 34;
export const TOWER_D = 22;

export type TowerId = "A" | "B";
export const TOWERS: { id: TowerId; name: string; x: number; z: number; rotY: number }[] = [
  { id: "A", name: "Tower Ambar", x: -30, z: 0, rotY: 0 },
  { id: "B", name: "Tower Bela", x: 30, z: 6, rotY: 0 },
];

export type Room = {
  name: string;
  /** Rectangle in plan metres, origin at the plan's top-left. */
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "living" | "bed" | "bath" | "kitchen" | "outdoor" | "service" | "circulation";
};

export type UnitType = {
  code: string;
  name: string;
  w: number;
  d: number;
  beds: number;
  baths: number;
  balconies: number;
  rooms: Room[];
};

const r = (name: string, x: number, y: number, x2: number, y2: number, kind: Room["kind"]): Room => ({
  name,
  x,
  y,
  w: +(x2 - x).toFixed(2),
  h: +(y2 - y).toFixed(2),
  kind,
});

export const UNIT_TYPES: Record<string, UnitType> = {
  A: {
    code: "A",
    name: "4 Bed Sky Corner",
    w: 13,
    d: 12.5,
    beds: 4,
    baths: 4,
    balconies: 2,
    rooms: [
      r("Balcony", 0, 0, 6, 1.6, "outdoor"),
      r("Living & Dining", 0, 1.6, 6, 7, "living"),
      r("Kitchen", 6, 0, 9.8, 3.4, "kitchen"),
      r("Utility", 9.8, 0, 13, 1.8, "service"),
      r("Powder", 9.8, 1.8, 13, 3.4, "bath"),
      r("Foyer", 6, 3.4, 9.8, 5, "circulation"),
      r("Passage", 6, 5, 9.8, 7, "circulation"),
      r("Study / Bed 4", 9.8, 3.4, 13, 6.6, "bed"),
      r("Bath 3", 9.8, 6.6, 13, 8.2, "bath"),
      r("Bedroom 3", 9.8, 8.2, 13, 12.5, "bed"),
      r("Bedroom 2", 6, 7, 9.8, 10.8, "bed"),
      r("Bath 2", 6, 10.8, 9.8, 12.5, "bath"),
      r("Master Bedroom", 0, 7, 4.2, 11, "bed"),
      r("Master Deck", 0, 11, 4.2, 12.5, "outdoor"),
      r("Master Bath", 4.2, 7, 6, 9.2, "bath"),
      r("Wardrobe", 4.2, 9.2, 6, 12.5, "service"),
    ],
  },
  B: {
    code: "B",
    name: "3 Bed Corner",
    w: 13,
    d: 11,
    beds: 3,
    baths: 3,
    balconies: 1,
    rooms: [
      r("Balcony", 0, 0, 6, 1.6, "outdoor"),
      r("Living & Dining", 0, 1.6, 6, 6.5, "living"),
      r("Kitchen", 6, 0, 9.5, 3.2, "kitchen"),
      r("Utility", 9.5, 0, 13, 1.6, "service"),
      r("Powder", 9.5, 1.6, 13, 3.2, "bath"),
      r("Foyer", 6, 3.2, 13, 5, "circulation"),
      r("Passage", 6, 5, 9.5, 6.5, "circulation"),
      r("Bath 2", 9.5, 5, 13, 6.5, "bath"),
      r("Master Bedroom", 0, 6.5, 4.3, 11, "bed"),
      r("Master Bath", 4.3, 6.5, 6.5, 8.6, "bath"),
      r("Wardrobe", 4.3, 8.6, 6.5, 11, "service"),
      r("Bedroom 2", 6.5, 6.5, 9.8, 11, "bed"),
      r("Bedroom 3", 9.8, 6.5, 13, 11, "bed"),
    ],
  },
  C: {
    code: "C",
    name: "3 Bed Lake View",
    w: 13,
    d: 11,
    beds: 3,
    baths: 3,
    balconies: 1,
    rooms: [
      r("Wraparound Deck", 0, 0, 13, 1.6, "outdoor"),
      r("Living & Dining", 0, 1.6, 7, 6.2, "living"),
      r("Kitchen", 7, 1.6, 10, 4.6, "kitchen"),
      r("Utility", 10, 1.6, 13, 3.1, "service"),
      r("Powder", 10, 3.1, 13, 4.6, "bath"),
      r("Foyer", 7, 4.6, 13, 6.2, "circulation"),
      r("Master Bedroom", 0, 6.2, 4.2, 11, "bed"),
      r("Master Bath", 4.2, 6.2, 6.4, 8.4, "bath"),
      r("Wardrobe", 4.2, 8.4, 6.4, 11, "service"),
      r("Bedroom 2", 6.4, 6.2, 9.7, 9.6, "bed"),
      r("Bath 2", 6.4, 9.6, 9.7, 11, "bath"),
      r("Bedroom 3", 9.7, 6.2, 13, 11, "bed"),
    ],
  },
  D: {
    code: "D",
    name: "2 Bed Garden View",
    w: 13,
    d: 9.5,
    beds: 2,
    baths: 2,
    balconies: 2,
    rooms: [
      r("Balcony", 0, 0, 5.5, 1.6, "outdoor"),
      r("Living & Dining", 0, 1.6, 5.5, 5.5, "living"),
      r("Kitchen", 5.5, 0, 9, 3, "kitchen"),
      r("Utility", 9, 0, 13, 1.5, "service"),
      r("Study", 9, 1.5, 13, 4.2, "living"),
      r("Foyer", 5.5, 3, 9, 5.5, "circulation"),
      r("Passage", 9, 4.2, 13, 5.5, "circulation"),
      r("Master Bedroom", 0, 5.5, 4.3, 9.5, "bed"),
      r("Master Bath", 4.3, 5.5, 6.3, 7.5, "bath"),
      r("Bath 2", 4.3, 7.5, 6.3, 9.5, "bath"),
      r("Bedroom 2", 6.3, 5.5, 9.8, 9.5, "bed"),
      r("Garden Deck", 9.8, 5.5, 13, 9.5, "outdoor"),
    ],
  },
};

/**
 * Where each of the four homes sits on a floor plate (tower-local metres,
 * plate spans x -17..17, z -11..11). flipX / flipZ keep every balcony on the
 * outside face of the tower.
 */
export const SLOTS = [
  { no: 1, type: "A", x0: -17, z0: -11, flipX: false, flipZ: false, facing: "North-West" },
  { no: 2, type: "B", x0: 17, z0: -11, flipX: true, flipZ: false, facing: "North-East" },
  { no: 3, type: "C", x0: 17, z0: 11, flipX: true, flipZ: true, facing: "South-East" },
  { no: 4, type: "D", x0: -17, z0: 11, flipX: false, flipZ: true, facing: "South-West" },
] as const;

/** Convert a plan rectangle into tower-local x/z centre + size. */
export function planRectToPlate(slotNo: number, rect: { x: number; y: number; w: number; h: number }) {
  const s = SLOTS[slotNo - 1];
  const cx = s.flipX ? s.x0 - (rect.x + rect.w / 2) : s.x0 + rect.x + rect.w / 2;
  const cz = s.flipZ ? s.z0 - (rect.y + rect.h / 2) : s.z0 + rect.y + rect.h / 2;
  return { cx, cz, sx: rect.w, sz: rect.h };
}

export type Status = "available" | "reserved" | "sold";

export type Unit = {
  id: string; // e.g. A-1203
  tower: TowerId;
  level: number;
  slot: number;
  type: UnitType;
  status: Status;
  carpetSqft: number;
  superSqft: number;
  priceCr: number;
  facing: string;
};

const SQM_TO_SQFT = 10.7639;

// Small deterministic PRNG so every visitor sees the same inventory.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildInventory(): Unit[] {
  const rand = mulberry32(20291231);
  const units: Unit[] = [];
  for (const t of TOWERS) {
    for (let level = FIRST_RES_LEVEL; level <= TOP_LEVEL; level++) {
      for (const s of SLOTS) {
        const type = UNIT_TYPES[s.type];
        const carpetSqm = type.w * type.d;
        const carpetSqft = Math.round(carpetSqm * SQM_TO_SQFT);
        const superSqft = Math.round(carpetSqft * 1.36);
        const rate = 14200 + level * 135 + (s.type === "C" ? 600 : 0); // rupees per sq ft
        const priceCr = +((superSqft * rate) / 1e7).toFixed(2);
        // Higher floors and lake-facing homes sell faster.
        const soldChance = 0.18 + (level / TOP_LEVEL) * 0.28 + (s.type === "C" ? 0.1 : 0);
        const roll = rand();
        const status: Status = roll < soldChance ? "sold" : roll < soldChance + 0.12 ? "reserved" : "available";
        units.push({
          id: `${t.id}-${level}${String(s.no).padStart(2, "0")}`,
          tower: t.id,
          level,
          slot: s.no,
          type,
          status,
          carpetSqft,
          superSqft,
          priceCr,
          facing: s.facing,
        });
      }
    }
  }
  return units;
}

export const UNITS = buildInventory();

export function unitsOn(tower: TowerId, level: number) {
  return UNITS.filter((u) => u.tower === tower && u.level === level);
}

export function getUnit(id: string | null) {
  return id ? UNITS.find((u) => u.id === id) ?? null : null;
}

export function levelLabel(level: number) {
  return `Level ${level}`;
}

export function formatPrice(cr: number) {
  return `₹${cr.toFixed(2)} Cr`;
}

export const STATUS_COLORS: Record<Status, string> = {
  available: "#7fae8a",
  reserved: "#d9a441",
  sold: "#8a8178",
};
