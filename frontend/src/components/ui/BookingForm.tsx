"use client";
import { useMemo, useState } from "react";
import { getUnit } from "@/lib/data";

const API = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001").replace(/\/$/, "");

type State = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; email: string } | { kind: "error"; message: string };

function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function BookingForm({ unitId, compact = false }: { unitId?: string | null; compact?: boolean }) {
  const unit = getUnit(unitId ?? null);
  const minDate = useMemo(tomorrow, []);
  const [state, setState] = useState<State>({ kind: "idle" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      name: String(fd.get("name") ?? "").trim(),
      email: String(fd.get("email") ?? "").trim(),
      phone: String(fd.get("phone") ?? "").trim(),
      date: String(fd.get("date") ?? ""),
      slot: String(fd.get("slot") ?? ""),
      message: String(fd.get("message") ?? "").trim(),
      unit: unit?.id ?? "",
      website: String(fd.get("website") ?? ""), // honeypot, humans leave it empty
    };
    const errs: Record<string, string> = {};
    if (data.name.length < 2) errs.name = "Please enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errs.email = "That email does not look right.";
    if (!/^\+?[0-9\s-]{8,16}$/.test(data.phone)) errs.phone = "Use 8 to 16 digits, with an optional +.";
    if (!data.date || data.date < minDate) errs.date = "Pick a date from tomorrow onwards.";
    setErrors(errs);
    const firstBad = Object.keys(errs)[0];
    if (firstBad) {
      (e.currentTarget.elements.namedItem(firstBad) as HTMLElement | null)?.focus();
      return;
    }

    setState({ kind: "sending" });
    try {
      const res = await fetch(`${API}/api/booking`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "We could not send your request. Please try again.");
      setState({ kind: "sent", email: data.email });
    } catch (err) {
      setState({ kind: "error", message: err instanceof Error ? err.message : "Network error. Please try again." });
    }
  }

  if (state.kind === "sent") {
    return (
      <div className="booking-done" role="status">
        <p className="eyebrow">Request received</p>
        <h3>See you at the site.</h3>
        <p>
          Our team will call you within one working day to confirm the slot. A copy of your request is on its way to <b>{state.email}</b>.
        </p>
        <button className="btn btn--ghost" onClick={() => setState({ kind: "idle" })}>
          Book another visit
        </button>
      </div>
    );
  }

  return (
    <form className={`booking-form${compact ? " booking-form--compact" : ""}`} onSubmit={onSubmit} noValidate>
      {unit && (
        <p className="booking-unit">
          Visit for <b>{unit.id}</b> · {unit.type.name}, Level {unit.level}
        </p>
      )}
      <div className="field-row">
        <Field label="Full name" name="name" error={errors.name} autoComplete="name" />
        <Field label="Email" name="email" type="email" error={errors.email} autoComplete="email" />
      </div>
      <div className="field-row">
        <Field label="Phone" name="phone" type="tel" error={errors.phone} autoComplete="tel" placeholder="+91 98xxx xxxxx" />
        <Field label="Preferred date" name="date" type="date" error={errors.date} min={minDate} />
      </div>
      <label className="field">
        <span>Time of day</span>
        <select name="slot" defaultValue="Morning (10 am to 1 pm)">
          <option>Morning (10 am to 1 pm)</option>
          <option>Afternoon (1 pm to 4 pm)</option>
          <option>Evening (4 pm to 7 pm)</option>
        </select>
      </label>
      <label className="field">
        <span>Message</span>
        <textarea name="message" rows={compact ? 2 : 3} maxLength={1000} placeholder="Anything we should prepare for your visit?" />
      </label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
      {state.kind === "error" && (
        <p className="form-error" role="alert">
          {state.message}
        </p>
      )}
      <button className="btn btn--gold btn--block" disabled={state.kind === "sending"}>
        {state.kind === "sending" ? "Sending..." : "Request a site visit"}
      </button>
      <p className="fine">We only use these details to arrange your visit.</p>
    </form>
  );
}

function Field({
  label,
  error,
  ...rest
}: { label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`field${error ? " has-error" : ""}`}>
      <span>{label}</span>
      <input {...rest} aria-invalid={!!error} />
      {error && <em>{error}</em>}
    </label>
  );
}
