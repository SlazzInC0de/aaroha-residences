"use client";
import { useEffect, useMemo, useState } from "react";
import {
  FIRST_RES_LEVEL,
  PROJECT,
  STATUS_COLORS,
  TOP_LEVEL,
  TOWERS,
  formatPrice,
  getUnit,
  unitsOn,
  type Unit,
} from "@/lib/data";
import { useStore, type Lighting } from "@/lib/store";
import { BookingForm } from "./BookingForm";
import { PlanDrawing } from "./PlanDrawing";

const towerName = (id: string) => TOWERS.find((t) => t.id === id)?.name ?? id;

export function Header() {
  const openBooking = useStore((s) => s.openBooking);
  const reset = useStore((s) => s.reset);
  return (
    <header className="topbar">
      <button className="wordmark" onClick={reset} aria-label="Back to the towers">
        <span className="wordmark__name">AAROHA</span>
        <span className="wordmark__sub">Residences · Whitefield</span>
      </button>
      <nav className="topnav">
        <a href="#about">About</a>
        <a href="#contact">Contact</a>
        <button className="btn btn--gold btn--sm" onClick={() => openBooking(useStore.getState().unitId)}>
          Book a viewing
        </button>
      </nav>
    </header>
  );
}

const LIGHTS: { id: Lighting; label: string }[] = [
  { id: "day", label: "Day" },
  { id: "sunset", label: "Sunset" },
  { id: "night", label: "Night" },
];

export function LightingSwitch() {
  const lighting = useStore((s) => s.lighting);
  const setLighting = useStore((s) => s.setLighting);
  return (
    <div className="lightswitch" role="radiogroup" aria-label="Lighting">
      {LIGHTS.map((l) => (
        <button key={l.id} role="radio" aria-checked={lighting === l.id} className={lighting === l.id ? "is-on" : ""} onClick={() => setLighting(l.id)}>
          <i className={`dot dot--${l.id}`} />
          {l.label}
        </button>
      ))}
    </div>
  );
}

export function Crumbs() {
  const step = useStore((s) => s.step);
  const tower = useStore((s) => s.tower);
  const level = useStore((s) => s.level);
  const unitId = useStore((s) => s.unitId);
  const goTo = useStore((s) => s.goTo);
  const reset = useStore((s) => s.reset);
  if (step === "building") return null;
  const back = () => {
    if (step === "tour") goTo("plan");
    else if (step === "plan") goTo("floor");
    else goTo("building");
  };
  return (
    <div className="crumbs">
      <button className="crumbs__back" onClick={back} aria-label="Go back">
        ← Back
      </button>
      <ol>
        <li>
          <button onClick={reset}>Towers</button>
        </li>
        <li>
          <button onClick={() => goTo("floor")} disabled={step === "floor"}>
            {towerName(tower)}, Level {level}
          </button>
        </li>
        {unitId && step !== "floor" && (
          <li>
            <button onClick={() => goTo("plan")} disabled={step === "plan"}>
              {unitId}
            </button>
          </li>
        )}
        {step === "tour" && <li>360° tour</li>}
      </ol>
    </div>
  );
}

export function HeroCopy() {
  const step = useStore((s) => s.step);
  const level = useStore((s) => s.level);
  if (step !== "building" || level !== null) return null;
  const available = 2 * (TOP_LEVEL - FIRST_RES_LEVEL + 1) * 4;
  return (
    <div className="hero-copy">
      <p className="eyebrow">{PROJECT.location} · Possession {PROJECT.possession}</p>
      <h1>
        AAROHA
        <span>Residences</span>
      </h1>
      <p className="hero-copy__tag">{PROJECT.tagline}</p>
      <p className="hero-copy__meta">
        2 towers · 30 levels · {available} homes · 3 to 4 bed
      </p>
      <p className="hint">Drag to orbit · Scroll to zoom · Hover a tower to pick a floor</p>
    </div>
  );
}

function StatusDots({ units }: { units: Unit[] }) {
  return (
    <span className="dots">
      {units.map((u) => (
        <i key={u.id} style={{ background: STATUS_COLORS[u.status] }} title={`${u.id}: ${u.status}`} />
      ))}
    </span>
  );
}

export function FloorPicker() {
  const step = useStore((s) => s.step);
  const tower = useStore((s) => s.tower);
  const level = useStore((s) => s.level);
  const hover = useStore((s) => s.hoverLevel);
  const setTower = useStore((s) => s.setTower);
  const pickLevel = useStore((s) => s.pickLevel);
  const setHoverLevel = useStore((s) => s.setHoverLevel);
  const openFloor = useStore((s) => s.openFloor);
  const [open, setOpen] = useState(true);
  useEffect(() => {
    // On phones the list starts folded so the towers stay visible.
    if (window.innerWidth < 760) setOpen(false);
  }, []);

  const levels = useMemo(() => {
    const out: number[] = [];
    for (let L = TOP_LEVEL; L >= FIRST_RES_LEVEL; L--) out.push(L);
    return out;
  }, []);

  useEffect(() => {
    if (level === null) return;
    document.querySelector(".picker__list .is-on")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [level, tower]);

  if (step !== "building") return null;
  const selUnits = level ? unitsOn(tower, level) : [];

  return (
    <aside className={`picker${open ? "" : " is-collapsed"}`} aria-label="Floor picker">
      <button className="picker__toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {open ? "Hide floors" : "Choose a floor"}
      </button>
      <div className="picker__head">
        <p className="eyebrow">Choose a floor</p>
        <div className="tabs" role="tablist">
          {TOWERS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tower === t.id} className={tower === t.id ? "is-on" : ""} onClick={() => setTower(t.id)}>
              {t.name}
            </button>
          ))}
        </div>
      </div>
      <ul className="picker__list" onMouseLeave={() => setHoverLevel(null)}>
        {levels.map((L) => {
          const us = unitsOn(tower, L);
          const avail = us.filter((u) => u.status === "available").length;
          const active = level === L;
          const hot = hover?.tower === tower && hover.level === L;
          return (
            <li key={L}>
              <button
                className={`${active ? "is-on" : ""}${hot ? " is-hot" : ""}`}
                onMouseEnter={() => setHoverLevel({ tower, level: L })}
                onFocus={() => setHoverLevel({ tower, level: L })}
                onClick={() => pickLevel(tower, L)}
              >
                <span className="picker__lvl">Level {L}</span>
                <StatusDots units={us} />
                <span className="picker__avail">{avail ? `${avail} free` : "Sold out"}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {level !== null && (
        <div className="picker__foot">
          <div>
            <b>Level {level}</b>
            <small>
              {towerName(tower)} · from {formatPrice(Math.min(...selUnits.map((u) => u.priceCr)))}
            </small>
          </div>
          <button className="btn btn--gold" onClick={openFloor}>
            View floor plan
          </button>
        </div>
      )}
      <Legend />
    </aside>
  );
}

function Legend() {
  return (
    <div className="legend">
      {(["available", "reserved", "sold"] as const).map((s) => (
        <span key={s}>
          <i style={{ background: STATUS_COLORS[s] }} />
          {s}
        </span>
      ))}
    </div>
  );
}

function UnitFacts({ u }: { u: Unit }) {
  return (
    <dl className="facts">
      <div>
        <dt>Carpet</dt>
        <dd>{u.carpetSqft.toLocaleString("en-IN")} sq ft</dd>
      </div>
      <div>
        <dt>Bedrooms</dt>
        <dd>{u.type.beds}</dd>
      </div>
      <div>
        <dt>Bathrooms</dt>
        <dd>{u.type.baths}</dd>
      </div>
      <div>
        <dt>Balconies</dt>
        <dd>{u.type.balconies}</dd>
      </div>
      <div>
        <dt>Facing</dt>
        <dd>{u.facing}</dd>
      </div>
      <div>
        <dt>Status</dt>
        <dd className={`status status--${u.status}`}>{u.status}</dd>
      </div>
    </dl>
  );
}

export function FloorPanel() {
  const step = useStore((s) => s.step);
  const tower = useStore((s) => s.tower);
  const level = useStore((s) => s.level);
  const hoverUnitId = useStore((s) => s.hoverUnitId);
  const setHoverUnit = useStore((s) => s.setHoverUnit);
  const openPlan = useStore((s) => s.openPlan);
  if (step !== "floor" || level === null) return null;
  const units = unitsOn(tower, level);
  const hu = getUnit(hoverUnitId);
  return (
    <>
      <aside className="floorpanel">
        <p className="eyebrow">{towerName(tower)}</p>
        <h2>Level {level}</h2>
        <p className="muted">Hover or tap a home on the plate to see it. Click to open its plan.</p>
        <ul className="unitlist">
          {units.map((u) => (
            <li key={u.id}>
              <button
                className={hoverUnitId === u.id ? "is-hot" : ""}
                onMouseEnter={() => setHoverUnit(u.id)}
                onFocus={() => setHoverUnit(u.id)}
                onClick={() => openPlan(u.id)}
              >
                <i style={{ background: STATUS_COLORS[u.status] }} />
                <span>
                  <b>{u.id}</b>
                  <small>{u.type.name}</small>
                </span>
                <em>{u.carpetSqft.toLocaleString("en-IN")} sq ft</em>
              </button>
            </li>
          ))}
        </ul>
        <Legend />
      </aside>
      {hu && (
        <div className="unitcard" role="dialog" aria-label={`${hu.id} details`}>
          <button className="unitcard__close" onClick={() => setHoverUnit(null)} aria-label="Close details">
            ×
          </button>
          <div className="unitcard__head">
            <div>
              <p className="eyebrow">{hu.id}</p>
              <h3>{hu.type.name}</h3>
            </div>
            <span className="unitcard__price">{hu.status === "sold" ? "Sold" : formatPrice(hu.priceCr)}</span>
          </div>
          <UnitFacts u={hu} />
          <button className="btn btn--gold btn--block" onClick={() => openPlan(hu.id)}>
            Open apartment plan
          </button>
        </div>
      )}
    </>
  );
}

export function PlanPanel() {
  const step = useStore((s) => s.step);
  const unitId = useStore((s) => s.unitId);
  const openTour = useStore((s) => s.openTour);
  const openBooking = useStore((s) => s.openBooking);
  const u = getUnit(unitId);
  if (step !== "plan" || !u) return null;
  return (
    <section className="planpanel" aria-label={`Plan of ${u.id}`}>
      <div className="planpanel__sheet">
        <PlanDrawing unit={u} />
      </div>
      <div className="planpanel__info">
        <p className="eyebrow">
          {u.id} · {towerName(u.tower)}, Level {u.level}
        </p>
        <h2>{u.type.name}</h2>
        <p className="planpanel__price">
          {u.status === "sold" ? "This home is sold. Similar homes are open on other floors." : <>Indicative price {formatPrice(u.priceCr)}</>}
        </p>
        <UnitFacts u={u} />
        <p className="muted small">
          Super built-up {u.superSqft.toLocaleString("en-IN")} sq ft. Ceiling height 3.1 m. Floor-to-ceiling glazing on two sides.
        </p>
        <div className="planpanel__actions">
          <button className="btn btn--ghost" onClick={() => openTour("living")}>
            Take the 360° tour
          </button>
          <button className="btn btn--gold" onClick={() => openBooking(u.id)}>
            Book a viewing
          </button>
        </div>
      </div>
    </section>
  );
}

export function TourBar() {
  const step = useStore((s) => s.step);
  const room = useStore((s) => s.room);
  const setRoom = useStore((s) => s.setRoom);
  const unitId = useStore((s) => s.unitId);
  const openBooking = useStore((s) => s.openBooking);
  const [hint, setHint] = useState(true);
  useEffect(() => {
    if (step !== "tour") return;
    setHint(true);
    const t = setTimeout(() => setHint(false), 4000);
    return () => clearTimeout(t);
  }, [step, room]);
  if (step !== "tour") return null;
  return (
    <>
      {hint && <div className="drag-hint">Drag to look around</div>}
      <div className="tourbar">
        <div className="tabs tabs--light" role="tablist" aria-label="Rooms">
          <button role="tab" aria-selected={room === "living"} className={room === "living" ? "is-on" : ""} onClick={() => setRoom("living")}>
            Living + Kitchen
          </button>
          <button role="tab" aria-selected={room === "bedroom"} className={room === "bedroom" ? "is-on" : ""} onClick={() => setRoom("bedroom")}>
            Master Bedroom
          </button>
        </div>
        <button className="btn btn--gold btn--sm" onClick={() => openBooking(unitId)}>
          Book a viewing
        </button>
      </div>
    </>
  );
}

export function BookingModal() {
  const open = useStore((s) => s.bookingOpen);
  const unitId = useStore((s) => s.bookingUnitId);
  const close = useStore((s) => s.closeBooking);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);
  if (!open) return null;
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Book a viewing" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal__card">
        <button className="modal__close" onClick={close} aria-label="Close">
          ×
        </button>
        <p className="eyebrow">Site visits, Monday to Sunday</p>
        <h2>Book a viewing</h2>
        <BookingForm unitId={unitId} compact />
      </div>
    </div>
  );
}

export function Loader() {
  const ready = useStore((s) => s.ready);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setGone(true), 900);
    return () => clearTimeout(t);
  }, [ready]);
  if (gone) return null;
  return (
    <div className={`loader${ready ? " is-done" : ""}`} aria-live="polite">
      <svg viewBox="0 0 120 160" className="loader__mark" aria-hidden="true">
        <path d="M20 150 V40 H50 V150 M70 150 V20 H100 V150 M10 150 H110" />
      </svg>
      <p>AAROHA</p>
      <small>Raising the towers</small>
    </div>
  );
}
