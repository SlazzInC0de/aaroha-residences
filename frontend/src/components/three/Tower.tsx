"use client";
import { Html } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  FIRST_RES_LEVEL,
  FLOOR_H,
  TOP_LEVEL,
  TOWER_D,
  TOWER_W,
  unitsOn,
  type TowerId,
} from "@/lib/data";
import { useStore } from "@/lib/store";
import { facadeTextures } from "@/lib/textures";
import { SITE_PRESETS } from "./SiteLighting";
import { InstancedBoxes, type BoxItem } from "./primitives";
import { FloorPlate } from "./FloorPlate";

const FLOORS = TOP_LEVEL - FIRST_RES_LEVEL + 1;
const PODIUM_TOP = (FIRST_RES_LEVEL - 1) * FLOOR_H;

export function levelY(level: number) {
  return (level - 1) * FLOOR_H;
}

const slabMat = new THREE.MeshStandardMaterial({ color: "#e8e1d4", roughness: 0.7 });
const finMat = new THREE.MeshStandardMaterial({ color: "#ddd5c6", roughness: 0.55, metalness: 0.15 });

export function Tower({ id, name, seed }: { id: TowerId; name: string; seed: number }) {
  const step = useStore((s) => s.step);
  const selTower = useStore((s) => s.tower);
  const selLevel = useStore((s) => s.level);
  const hover = useStore((s) => s.hoverLevel);
  const lighting = useStore((s) => s.lighting);
  const pickLevel = useStore((s) => s.pickLevel);
  const setHoverLevel = useStore((s) => s.setHoverLevel);
  const openFloor = useStore((s) => s.openFloor);

  const isOpen = (step === "floor" || step === "plan") && selTower === id && selLevel !== null;
  // When a floor is opened, everything above it is lifted away.
  const topShown = isOpen ? selLevel! - 1 : TOP_LEVEL;
  const floorsShown = Math.max(topShown - FIRST_RES_LEVEL + 1, 0);
  const bodyH = floorsShown * FLOOR_H;

  const tex = useMemo(() => facadeTextures(seed), [seed]);
  const facade = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: tex.map,
        emissiveMap: tex.emissiveMap,
        emissive: new THREE.Color("#ffffff"),
        metalness: 0.55,
        roughness: 0.18,
      }),
    [tex],
  );

  useEffect(() => {
    const P = SITE_PRESETS[lighting];
    facade.emissiveIntensity = P.windows;
    facade.color.set(lighting === "night" ? "#5b6572" : "#ffffff");
    facade.envMapIntensity = lighting === "night" ? 0.4 : 1.2;
  }, [lighting, facade]);

  useEffect(() => {
    // Show only the bottom `floorsShown` rows of the facade texture.
    for (const t of [tex.map, tex.emissiveMap]) {
      t.repeat.set(1, floorsShown / FLOORS);
      t.offset.set(0, 0);
      t.needsUpdate = true;
    }
  }, [floorsShown, tex]);

  const slabs = useMemo<BoxItem[]>(() => {
    const out: BoxItem[] = [];
    for (let L = FIRST_RES_LEVEL; L <= topShown + 1 && L <= TOP_LEVEL + 1; L++) {
      if (isOpen && L === selLevel) continue; // the open plate draws its own slab
      out.push({ p: [0, levelY(L), 0], s: [TOWER_W + 0.7, 0.32, TOWER_D + 0.7] });
    }
    return out;
  }, [topShown, isOpen, selLevel]);

  const fins = useMemo<BoxItem[]>(() => {
    const out: BoxItem[] = [];
    const crownExtra = isOpen ? 0 : 7;
    const h = bodyH + crownExtra;
    const y = PODIUM_TOP + h / 2;
    // Corner columns plus a few slim fins per face.
    for (const x of [-TOWER_W / 2, -TOWER_W / 6, TOWER_W / 6, TOWER_W / 2]) {
      const corner = Math.abs(x) === TOWER_W / 2;
      out.push({ p: [x, y, TOWER_D / 2 + 0.4], s: [corner ? 1.2 : 0.4, h, 0.8] });
      out.push({ p: [x, y, -TOWER_D / 2 - 0.4], s: [corner ? 1.2 : 0.4, h, 0.8] });
    }
    for (const z of [-TOWER_D / 6, TOWER_D / 6]) {
      out.push({ p: [TOWER_W / 2 + 0.4, y, z], s: [0.8, h, 0.4] });
      out.push({ p: [-TOWER_W / 2 - 0.4, y, z], s: [0.8, h, 0.4] });
    }
    return out;
  }, [bodyH, isOpen]);

  const levelFromEvent = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    const L = Math.floor(e.point.y / FLOOR_H) + 1;
    return Math.min(Math.max(L, FIRST_RES_LEVEL), topShown);
  };

  const interactive = step === "building";
  const showHover = interactive && hover?.tower === id;
  const showSel = interactive && selTower === id && selLevel !== null;

  return (
    <group>
      {floorsShown > 0 && (
        <mesh
          position={[0, PODIUM_TOP + bodyH / 2, 0]}
          material={facade}
          castShadow
          receiveShadow
          onPointerMove={(e) => {
            if (!interactive) return;
            e.stopPropagation();
            const L = levelFromEvent(e);
            if (!hover || hover.level !== L || hover.tower !== id) setHoverLevel({ tower: id, level: L });
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            setHoverLevel(null);
            document.body.style.cursor = "";
          }}
          onClick={(e) => {
            if (!interactive) return;
            e.stopPropagation();
            pickLevel(id, levelFromEvent(e));
          }}
        >
          <boxGeometry args={[TOWER_W - 0.4, bodyH, TOWER_D - 0.4]} />
        </mesh>
      )}

      <InstancedBoxes items={slabs} material={slabMat} />
      <InstancedBoxes items={fins} material={finMat} />

      {/* Crown and roof garden */}
      {!isOpen && (
        <group position={[0, levelY(TOP_LEVEL + 1), 0]}>
          <mesh position={[0, 0.5, 0]} receiveShadow castShadow>
            <boxGeometry args={[TOWER_W - 4, 1, TOWER_D - 4]} />
            <meshStandardMaterial color="#6d7f4e" roughness={1} />
          </mesh>
          <mesh position={[6, 2.2, 0]} castShadow>
            <boxGeometry args={[10, 4.4, 8]} />
            <meshStandardMaterial color="#d9d1c2" roughness={0.6} />
          </mesh>
          <mesh position={[0, 6.6, 0]}>
            <boxGeometry args={[TOWER_W + 1.6, 0.6, TOWER_D + 1.6]} />
            <meshStandardMaterial color="#ddd5c6" roughness={0.55} metalness={0.15} />
          </mesh>
        </group>
      )}

      {/* Ghost of the lifted floors, so the visitor keeps a sense of height */}
      {isOpen && selLevel! < TOP_LEVEL && (
        <mesh position={[0, (levelY(selLevel! + 1) + levelY(TOP_LEVEL + 1)) / 2, 0]}>
          <boxGeometry args={[TOWER_W, levelY(TOP_LEVEL + 1) - levelY(selLevel! + 1), TOWER_D]} />
          <meshBasicMaterial color="#e2c48a" transparent opacity={0.05} depthWrite={false} />
        </mesh>
      )}

      {isOpen && <FloorPlate tower={id} level={selLevel!} />}

      {showHover && hover && !(showSel && hover.level === selLevel) && (
        <LevelBand level={hover.level} strong={false} />
      )}
      {showSel && <LevelBand level={selLevel!} strong />}

      {showHover && hover && hover.level !== selLevel && (
        <Html position={[TOWER_W / 2 + 3, levelY(hover.level) + FLOOR_H / 2, TOWER_D / 2]} zIndexRange={[20, 0]} pointerEvents="none">
          <div className="tag tag--hover">
            <span>Level {hover.level}</span>
            <small>{name}</small>
          </div>
        </Html>
      )}
      {showSel && (
        <Html position={[TOWER_W / 2 + 3, levelY(selLevel!) + FLOOR_H / 2, TOWER_D / 2]} zIndexRange={[30, 0]}>
          <SelectedTag tower={id} towerName={name} level={selLevel!} onOpen={openFloor} />
        </Html>
      )}
    </group>
  );
}

function LevelBand({ level, strong }: { level: number; strong: boolean }) {
  return (
    <mesh position={[0, levelY(level) + FLOOR_H / 2, 0]} renderOrder={2}>
      <boxGeometry args={[TOWER_W + 2.6, FLOOR_H - 0.25, TOWER_D + 2.6]} />
      <meshBasicMaterial color={strong ? "#f2c879" : "#f6e3bd"} transparent opacity={strong ? 0.62 : 0.32} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function SelectedTag({ tower, towerName, level, onOpen }: { tower: TowerId; towerName: string; level: number; onOpen: () => void }) {
  const avail = unitsOn(tower, level).filter((u) => u.status === "available").length;
  return (
    <div className="tag tag--selected">
      <span className="tag__level">Level {level}</span>
      <small>
        {towerName} · {avail} of 4 homes available
      </small>
      <button className="btn btn--gold btn--sm" onClick={onOpen}>
        View floor plan
      </button>
    </div>
  );
}
