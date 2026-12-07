import { create } from "zustand";
import type { TowerId } from "./data";

export type Step = "building" | "floor" | "plan" | "tour";
export type Lighting = "day" | "sunset" | "night";
export type RoomId = "living" | "bedroom";

type State = {
  step: Step;
  tower: TowerId;
  level: number | null;
  hoverLevel: { tower: TowerId; level: number } | null;
  unitId: string | null;
  hoverUnitId: string | null;
  lighting: Lighting;
  room: RoomId;
  bookingOpen: boolean;
  bookingUnitId: string | null;
  ready: boolean;

  setTower: (t: TowerId) => void;
  pickLevel: (tower: TowerId, level: number) => void;
  setHoverLevel: (h: State["hoverLevel"]) => void;
  openFloor: () => void;
  setHoverUnit: (id: string | null) => void;
  openPlan: (id: string) => void;
  openTour: (room?: RoomId) => void;
  setRoom: (r: RoomId) => void;
  setLighting: (l: Lighting) => void;
  goTo: (s: Step) => void;
  reset: () => void;
  openBooking: (unitId?: string | null) => void;
  closeBooking: () => void;
  setReady: () => void;
};

export const useStore = create<State>((set, get) => ({
  step: "building",
  tower: "A",
  level: null,
  hoverLevel: null,
  unitId: null,
  hoverUnitId: null,
  lighting: "day",
  room: "living",
  bookingOpen: false,
  bookingUnitId: null,
  ready: false,

  setTower: (tower) => set({ tower, level: null }),
  pickLevel: (tower, level) => set({ tower, level, step: "building" }),
  setHoverLevel: (hoverLevel) => set({ hoverLevel }),
  openFloor: () => get().level && set({ step: "floor", unitId: null, hoverUnitId: null }),
  setHoverUnit: (hoverUnitId) => set({ hoverUnitId }),
  openPlan: (unitId) => set({ unitId, step: "plan" }),
  openTour: (room) => set((s) => ({ step: "tour", room: room ?? s.room })),
  setRoom: (room) => set({ room }),
  setLighting: (lighting) => set({ lighting }),
  goTo: (step) => set({ step }),
  reset: () => set({ step: "building", level: null, unitId: null, hoverUnitId: null }),
  openBooking: (unitId = null) => set({ bookingOpen: true, bookingUnitId: unitId }),
  closeBooking: () => set({ bookingOpen: false }),
  setReady: () => set({ ready: true }),
}));
