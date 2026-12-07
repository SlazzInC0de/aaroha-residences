"use client";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

type V3 = [number, number, number];

/** A simple box with a colour or a shared material. */
export function Box({
  p,
  s,
  c = "#ffffff",
  m,
  r,
  cast = true,
  receive = true,
  roughness = 0.8,
  metalness = 0,
  emissive,
  emissiveIntensity = 1,
}: {
  p: V3;
  s: V3;
  c?: string;
  m?: THREE.Material;
  r?: V3;
  cast?: boolean;
  receive?: boolean;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
}) {
  return (
    <mesh position={p} rotation={r} castShadow={cast} receiveShadow={receive} material={m}>
      <boxGeometry args={s} />
      {!m && (
        <meshStandardMaterial
          color={c}
          roughness={roughness}
          metalness={metalness}
          emissive={emissive ?? "#000000"}
          emissiveIntensity={emissive ? emissiveIntensity : 0}
        />
      )}
    </mesh>
  );
}

export type BoxItem = { p: V3; s: V3; color?: string };

/** Many boxes in one draw call. */
export function InstancedBoxes({
  items,
  material,
  cast = true,
  receive = true,
}: {
  items: BoxItem[];
  material: THREE.Material;
  cast?: boolean;
  receive?: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const hasColor = items.some((i) => i.color);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const col = new THREE.Color();
    items.forEach((it, i) => {
      m.compose(new THREE.Vector3(...it.p), q, new THREE.Vector3(...it.s));
      mesh.setMatrixAt(i, m);
      if (hasColor) mesh.setColorAt(i, col.set(it.color ?? "#ffffff"));
    });
    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items, hasColor]);

  if (items.length === 0) return null;
  return (
    <instancedMesh
      key={items.length}
      ref={ref}
      args={[geo, material, items.length]}
      castShadow={cast}
      receiveShadow={receive}
    />
  );
}
