import { SLOTS, type Room, type Unit } from "@/lib/data";

const S = 40; // px per metre
const PAD = 70;

const FILL: Record<Room["kind"], string> = {
  living: "#efe4d0",
  bed: "#ece0ca",
  bath: "#e3e6e6",
  kitchen: "#e9e3d6",
  outdoor: "#e2e7d8",
  service: "#e8e2d6",
  circulation: "#f1ebe0",
};

/** Blueprint-style floor plan, drawn straight from the plan data. */
export function PlanDrawing({ unit }: { unit: Unit }) {
  const { type } = unit;
  const W = type.w * S;
  const D = type.d * S;
  const slot = SLOTS[unit.slot - 1];
  const northUp = !slot.flipZ;
  const vbW = W + PAD * 2;
  const vbH = D + PAD * 2;

  return (
    <svg
      className="plan-svg"
      viewBox={`0 0 ${vbW} ${vbH}`}
      role="img"
      aria-label={`Floor plan of ${unit.id}, ${type.name}`}
    >
      <defs>
        <pattern id="grid" width={S / 2} height={S / 2} patternUnits="userSpaceOnUse">
          <path d={`M ${S / 2} 0 L 0 0 0 ${S / 2}`} fill="none" stroke="#1f3b5a" strokeOpacity="0.07" strokeWidth="1" />
        </pattern>
        <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#1f3b5a" strokeOpacity="0.18" strokeWidth="2" />
        </pattern>
      </defs>
      <rect width={vbW} height={vbH} fill="url(#grid)" />

      <g transform={`translate(${PAD} ${PAD})`}>
        {type.rooms.map((r) => {
          const x = r.x * S;
          const y = r.y * S;
          const w = r.w * S;
          const h = r.h * S;
          const small = r.w < 2.6 || r.h < 2;
          return (
            <g key={r.name}>
              <rect x={x} y={y} width={w} height={h} fill={FILL[r.kind]} />
              {r.kind === "outdoor" && <rect x={x} y={y} width={w} height={h} fill="url(#hatch)" />}
              <rect x={x} y={y} width={w} height={h} fill="none" stroke="#1f3b5a" strokeWidth={r.kind === "outdoor" ? 1.5 : 3} strokeDasharray={r.kind === "outdoor" ? "6 4" : undefined} />
              <text x={x + w / 2} y={y + h / 2 - (small ? 2 : 6)} textAnchor="middle" className="plan-room" style={{ fontSize: small ? 10 : 13 }}>
                {r.name}
              </text>
              {!small && (
                <text x={x + w / 2} y={y + h / 2 + 12} textAnchor="middle" className="plan-dim">
                  {r.w.toFixed(1)} × {r.h.toFixed(1)} m
                </text>
              )}
            </g>
          );
        })}

        {/* Outer wall */}
        <rect x={0} y={0} width={W} height={D} fill="none" stroke="#14273d" strokeWidth={7} />
        {/* Glazing on the two outside faces (top and left of the drawing) */}
        {type.rooms
          .filter((r) => r.kind !== "service" && r.kind !== "bath" && r.kind !== "circulation")
          .flatMap((r) => {
            const out: React.ReactNode[] = [];
            if (r.y === 0) out.push(<line key={r.name + "t"} x1={r.x * S + 10} y1={0} x2={(r.x + r.w) * S - 10} y2={0} stroke="#f5efe4" strokeWidth={3} />);
            if (r.x === 0) out.push(<line key={r.name + "l"} x1={0} y1={r.y * S + 10} x2={0} y2={(r.y + r.h) * S - 10} stroke="#f5efe4" strokeWidth={3} />);
            return out;
          })}

        {/* Overall dimensions */}
        <g className="plan-dimline">
          <line x1={0} y1={-34} x2={W} y2={-34} />
          <line x1={0} y1={-40} x2={0} y2={-28} />
          <line x1={W} y1={-40} x2={W} y2={-28} />
          <text x={W / 2} y={-42} textAnchor="middle">
            {type.w.toFixed(1)} m
          </text>
          <line x1={-34} y1={0} x2={-34} y2={D} />
          <line x1={-40} y1={0} x2={-28} y2={0} />
          <line x1={-40} y1={D} x2={-28} y2={D} />
          <text x={-42} y={D / 2} textAnchor="middle" transform={`rotate(-90 ${-42} ${D / 2})`}>
            {type.d.toFixed(1)} m
          </text>
        </g>
      </g>

      {/* North arrow */}
      <g transform={`translate(${vbW - 38} ${vbH - 44}) rotate(${northUp ? 0 : 180})`}>
        <circle r={18} fill="none" stroke="#1f3b5a" strokeWidth={1.5} />
        <path d="M 0 -14 L 6 8 L 0 3 L -6 8 Z" fill="#1f3b5a" />
      </g>
      <text x={vbW - 38} y={vbH - 12} textAnchor="middle" className="plan-dim">
        N
      </text>
      {/* Scale bar */}
      <g transform={`translate(${PAD} ${vbH - 26})`} className="plan-dimline">
        <rect x={0} y={-6} width={S} height={6} fill="#1f3b5a" />
        <rect x={S} y={-6} width={S} height={6} fill="none" stroke="#1f3b5a" />
        <text x={0} y={12}>0</text>
        <text x={S * 2} y={12} textAnchor="end">
          2 m
        </text>
      </g>
    </svg>
  );
}
