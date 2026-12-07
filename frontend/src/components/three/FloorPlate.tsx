"use client";
import { Html } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import {
  STATUS_COLORS,
  TOWER_D,
  TOWER_W,
  planRectToPlate,
  unitsOn,
  type Room,
  type TowerId,
} from "@/lib/data";
import { useStore } from "@/lib/store";
import { InstancedBoxes, type BoxItem } from "./primitives";
import { levelY } from "./Tower";

const KIND_COLORS: Record<Room["kind"], string> = {
  living: "#c9a27a",
  bed: "#b98f68",
  bath: "#d9d6d0",
  kitchen: "#cfc7ba",
  outdoor: "#9aa38a",
  service: "#c2b8a8",
  circulation: "#d3c2a6",
};

const WALL_H = 1.25;
const SLAB_TOP = 0.16;

const wallMat = new THREE.MeshStandardMaterial({ color: "#f4efe6", roughness: 0.85 });
const floorMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.75 });

export function FloorPlate({ tower, level }: { tower: TowerId; level: number }) {
  const step = useStore((s) => s.step);
  const hoverUnitId = useStore((s) => s.hoverUnitId);
  const unitId = useStore((s) => s.unitId);
  const setHoverUnit = useStore((s) => s.setHoverUnit);
  const openPlan = useStore((s) => s.openPlan);
  const units = useMemo(() => unitsOn(tower, level), [tower, level]);

  const { floors, walls } = useMemo(() => {
    const floors: BoxItem[] = [];
    const walls: BoxItem[] = [];
    const T = 0.14;
    for (const u of units) {
      for (const room of u.type.rooms) {
        const { cx, cz, sx, sz } = planRectToPlate(u.slot, room);
        floors.push({ p: [cx, SLAB_TOP + 0.02, cz], s: [sx - 0.02, 0.04, sz - 0.02], color: KIND_COLORS[room.kind] });
        if (room.kind === "outdoor") continue;
        const y = SLAB_TOP + WALL_H / 2;
        walls.push({ p: [cx, y, cz - sz / 2], s: [sx + T, WALL_H, T] });
        walls.push({ p: [cx, y, cz + sz / 2], s: [sx + T, WALL_H, T] });
        walls.push({ p: [cx - sx / 2, y, cz], s: [T, WALL_H, sz + T] });
        walls.push({ p: [cx + sx / 2, y, cz], s: [T, WALL_H, sz + T] });
      }
    }
    return { floors, walls };
  }, [units]);

  return (
    <group position={[0, levelY(level), 0]}>
      {/* Slab */}
      <mesh receiveShadow castShadow>
        <boxGeometry args={[TOWER_W + 0.7, 0.32, TOWER_D + 0.7]} />
        <meshStandardMaterial color="#e8e1d4" roughness={0.7} />
      </mesh>
      <InstancedBoxes items={floors} material={floorMat} cast={false} />
      <InstancedBoxes items={walls} material={wallMat} />

      {/* Core: lifts, stairs, lobby */}
      <mesh position={[0, SLAB_TOP + 0.03, 0]} receiveShadow>
        <boxGeometry args={[8, 0.05, TOWER_D]} />
        <meshStandardMaterial color="#8d8478" roughness={0.9} />
      </mesh>
      {[-2.2, 0, 2.2].map((x) => (
        <mesh key={x} position={[x, SLAB_TOP + 1.4, -1.5]} castShadow>
          <boxGeometry args={[1.9, 2.8, 2.2]} />
          <meshStandardMaterial color="#5a524a" roughness={0.6} metalness={0.2} />
        </mesh>
      ))}
      <mesh position={[0, SLAB_TOP + 1.4, 4]} castShadow>
        <boxGeometry args={[6.4, 2.8, 3]} />
        <meshStandardMaterial color="#6b6259" roughness={0.8} />
      </mesh>

      {/* Low glass parapet on the edge of the plate */}
      <mesh position={[0, SLAB_TOP + 0.6, 0]}>
        <boxGeometry args={[TOWER_W + 0.4, 1.2, TOWER_D + 0.4]} />
        <meshStandardMaterial color="#cfe3ef" transparent opacity={0.12} roughness={0.05} metalness={0.3} side={THREE.BackSide} depthWrite={false} />
      </mesh>

      {units.map((u) => {
        const rect = planRectToPlate(u.slot, { x: 0, y: 0, w: u.type.w, h: u.type.d });
        const isSel = step === "plan" && unitId === u.id;
        const isHover = hoverUnitId === u.id;
        const dim = step === "plan" && !isSel;
        const color = isSel ? "#f2c879" : STATUS_COLORS[u.status];
        const opacity = isSel ? 0.55 : isHover ? 0.55 : dim ? 0.08 : 0.26;
        return (
          <group key={u.id}>
            <mesh
              position={[rect.cx, SLAB_TOP + WALL_H + 0.05, rect.cz]}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoverUnit(u.id);
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={(e) => {
                if ((e.nativeEvent as PointerEvent).pointerType === "touch") return;
                setHoverUnit(null);
                document.body.style.cursor = "";
              }}
              onClick={(e) => {
                e.stopPropagation();
                const touch = (e.nativeEvent as PointerEvent).pointerType === "touch";
                if (touch && step === "floor") {
                  setHoverUnit(u.id);
                  return;
                }
                openPlan(u.id);
              }}
            >
              <boxGeometry args={[rect.sx - 0.2, 0.06, rect.sz - 0.2]} />
              <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
            </mesh>
            {!dim && (
              <Html position={[rect.cx, SLAB_TOP + WALL_H + 1.4, rect.cz]} center pointerEvents="none" zIndexRange={[15, 0]}>
                <div className={`unit-pin unit-pin--${u.status}${isHover || isSel ? " is-active" : ""}`}>
                  <b>{u.id}</b>
                  <span>{u.type.name}</span>
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}
