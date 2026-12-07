"use client";
import { CameraControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { FIRST_RES_LEVEL, FLOOR_H, TOWERS, getUnit, planRectToPlate } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Landscape } from "./Landscape";
import { SiteLighting, SITE_PRESETS } from "./SiteLighting";
import { Tower, levelY } from "./Tower";

const PODIUM_H = (FIRST_RES_LEVEL - 1) * FLOOR_H;

function Podium() {
  const lighting = useStore((s) => s.lighting);
  const glow = SITE_PRESETS[lighting].lamps;
  return (
    <group>
      {/* Two-level podium: lobby, clubhouse, retail */}
      <mesh position={[0, PODIUM_H / 2, 3]} castShadow receiveShadow>
        <boxGeometry args={[112, PODIUM_H, 46]} />
        <meshStandardMaterial color="#d8cfbf" roughness={0.75} />
      </mesh>
      {/* Lobby glazing band */}
      <mesh position={[0, 2.2, 26.1]}>
        <boxGeometry args={[100, 3.2, 0.2]} />
        <meshStandardMaterial color="#3a4450" metalness={0.6} roughness={0.15} emissive="#ffcf8a" emissiveIntensity={glow * 0.5} />
      </mesh>
      {/* Roof deck */}
      <mesh position={[0, PODIUM_H + 0.12, 3]} receiveShadow>
        <boxGeometry args={[110, 0.24, 44]} />
        <meshStandardMaterial color="#c4b8a3" roughness={0.9} />
      </mesh>
      {/* Lawns on the deck */}
      {[-30, 30].map((x) => (
        <mesh key={x} position={[x, PODIUM_H + 0.3, 20]} receiveShadow>
          <boxGeometry args={[30, 0.2, 7]} />
          <meshStandardMaterial color="#6f8a4f" roughness={1} />
        </mesh>
      ))}
      {/* Infinity pool between the towers */}
      <mesh position={[0, PODIUM_H + 0.32, 4]} receiveShadow>
        <boxGeometry args={[19, 0.24, 26]} />
        <meshStandardMaterial
          color={lighting === "night" ? "#1d6f8a" : "#5fb2c8"}
          emissive="#27b3d6"
          emissiveIntensity={lighting === "night" ? 0.8 : 0.05}
          metalness={0.2}
          roughness={0.05}
        />
      </mesh>
      {/* Pergolas */}
      {[-6, 6].map((x) => (
        <group key={x} position={[x, PODIUM_H + 0.2, 21]}>
          {[-1.6, 1.6].map((dz) => (
            <mesh key={dz} position={[0, 1.4, dz]} castShadow>
              <boxGeometry args={[0.2, 2.8, 0.2]} />
              <meshStandardMaterial color="#5d4a3a" />
            </mesh>
          ))}
          <mesh position={[0, 2.9, 0]} castShadow>
            <boxGeometry args={[3, 0.15, 3.8]} />
            <meshStandardMaterial color="#6e5948" />
          </mesh>
        </group>
      ))}
      {/* Drop-off canopy */}
      <mesh position={[0, 4.4, 30]} castShadow>
        <boxGeometry args={[24, 0.4, 8]} />
        <meshStandardMaterial color="#cdbf9f" metalness={0.35} roughness={0.45} />
      </mesh>
    </group>
  );
}

type Controls = React.ElementRef<typeof CameraControls>;

function CameraRig() {
  // After the 360° tour the default controls are briefly the tour's
  // OrbitControls, so only use them once CameraControls is back.
  const raw = useThree((s) => s.controls) as unknown as Controls | null;
  const controls = raw && typeof raw.setLookAt === "function" ? raw : null;
  const step = useStore((s) => s.step);
  const tower = useStore((s) => s.tower);
  const level = useStore((s) => s.level);
  const unitId = useStore((s) => s.unitId);
  const first = useRef(true);
  const idleSince = useRef(0);
  const userActive = useRef(false);

  useEffect(() => {
    if (!controls) return;
    const animate = !first.current;
    first.current = false;
    const t = TOWERS.find((x) => x.id === tower)!;
    const narrow = typeof window !== "undefined" && window.innerWidth < 760;
    const k = narrow ? 2.1 : 1;

    if (step === "building" && level === null) {
      controls.setLookAt(narrow ? 0 : 10, 72 * k, 265 * k, narrow ? 0 : -14, 46, 0, animate);
    } else if (step === "building" && level !== null) {
      const y = levelY(level) + FLOOR_H / 2;
      const side = t.x < 0 ? -1 : 1;
      const shift = narrow ? 0 : 20;
      controls.setLookAt(t.x + side * 70 * k + shift, y + 22, t.z + 95 * k, t.x + shift, y, t.z, animate);
    } else if (step === "floor" && level !== null) {
      const y = levelY(level);
      controls.setLookAt(t.x + 3, y + 66 * k, t.z + 46 * k, t.x, y, t.z + 2, animate);
    } else if (step === "plan" && level !== null) {
      const u = getUnit(unitId);
      if (u) {
        const rect = planRectToPlate(u.slot, { x: 0, y: 0, w: u.type.w, h: u.type.d });
        const y = levelY(level);
        // Frame the home slightly to the left so the plan panel does not cover it.
        const off = narrow ? 0 : 16;
        controls.setLookAt(t.x + rect.cx + off, y + 38, t.z + rect.cz + 30, t.x + rect.cx + off, y, t.z + rect.cz, animate);
      }
    }
  }, [controls, step, tower, level, unitId]);

  useEffect(() => {
    if (!controls) return;
    const start = () => {
      userActive.current = true;
    };
    const end = () => {
      userActive.current = false;
      idleSince.current = performance.now();
    };
    controls.addEventListener("controlstart", start);
    controls.addEventListener("controlend", end);
    return () => {
      controls.removeEventListener("controlstart", start);
      controls.removeEventListener("controlend", end);
    };
  }, [controls]);

  // Slow drift around the site when nobody is touching it.
  useFrame((_, dt) => {
    if (!controls || step !== "building" || level !== null || userActive.current) return;
    if (performance.now() - idleSince.current < 5000) return;
    controls.azimuthAngle += dt * 0.05;
  });

  return null;
}

export function SiteWorld() {
  const step = useStore((s) => s.step);
  return (
    <>
      <SiteLighting />
      <CameraControls
        makeDefault
        minDistance={25}
        maxDistance={520}
        maxPolarAngle={Math.PI / 2.08}
        smoothTime={0.6}
        dollySpeed={0.6}
        truckSpeed={step === "building" ? 0 : 1}
      />
      <CameraRig />
      <Landscape />
      <Podium />
      {TOWERS.map((t, i) => (
        <group key={t.id} position={[t.x, 0, t.z]} rotation-y={t.rotY}>
          <Tower id={t.id} name={t.name} seed={11 + i * 37} />
        </group>
      ))}
    </>
  );
}
