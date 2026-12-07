"use client";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { SITE_PRESETS } from "./SiteLighting";
import { InstancedBoxes, type BoxItem } from "./primitives";

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const LAKE = { x: -230, z: -120, rx: 140, rz: 90 };

function inLake(x: number, z: number, pad = 0) {
  const dx = (x - LAKE.x) / (LAKE.rx + pad);
  const dz = (z - LAKE.z) / (LAKE.rz + pad);
  return dx * dx + dz * dz < 1;
}

function Trees() {
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const pts = useMemo(() => {
    const rand = seeded(42);
    const out: { x: number; z: number; s: number; hue: number }[] = [];
    // Avenue along the main road.
    for (let x = -300; x <= 300; x += 14) {
      out.push({ x, z: 52, s: 0.9 + rand() * 0.4, hue: rand() });
      out.push({ x: x + 7, z: 82, s: 0.9 + rand() * 0.4, hue: rand() });
    }
    // Around the podium.
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const x = Math.cos(a) * (72 + rand() * 8);
      const z = 3 + Math.sin(a) * (36 + rand() * 6);
      out.push({ x, z, s: 0.8 + rand() * 0.6, hue: rand() });
    }
    // Lake edge and scattered parkland.
    for (let i = 0; i < 160; i++) {
      const x = -520 + rand() * 1040;
      const z = -480 + rand() * 520;
      if (inLake(x, z, 10)) continue;
      if (Math.abs(x) < 85 && z > -40 && z < 50) continue;
      out.push({ x, z, s: 0.8 + rand() * 0.9, hue: rand() });
    }
    for (let i = 0; i < 70; i++) {
      const a = rand() * Math.PI * 2;
      const x = LAKE.x + Math.cos(a) * (LAKE.rx + 6 + rand() * 18);
      const z = LAKE.z + Math.sin(a) * (LAKE.rz + 6 + rand() * 18);
      out.push({ x, z, s: 0.9 + rand() * 0.6, hue: rand() });
    }
    return out;
  }, []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    pts.forEach((p, i) => {
      m.compose(new THREE.Vector3(p.x, 1.6 * p.s, p.z), q, new THREE.Vector3(0.5 * p.s, 3.2 * p.s, 0.5 * p.s));
      trunks.current!.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(p.x, 5 * p.s, p.z), q, new THREE.Vector3(3.2 * p.s, 3.6 * p.s, 3.2 * p.s));
      crowns.current!.setMatrixAt(i, m);
      crowns.current!.setColorAt(i, c.setHSL(0.24 + p.hue * 0.08, 0.32, 0.22 + p.hue * 0.1));
    });
    trunks.current!.instanceMatrix.needsUpdate = true;
    crowns.current!.instanceMatrix.needsUpdate = true;
    crowns.current!.instanceColor!.needsUpdate = true;
  }, [pts]);

  return (
    <group>
      <instancedMesh ref={trunks} args={[undefined, undefined, pts.length]} castShadow>
        <cylinderGeometry args={[0.5, 0.7, 1, 6]} />
        <meshStandardMaterial color="#4b3a2c" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[undefined, undefined, pts.length]} castShadow receiveShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={0.95} flatShading />
      </instancedMesh>
    </group>
  );
}

function Context() {
  const lighting = useStore((s) => s.lighting);
  const items = useMemo<BoxItem[]>(() => {
    const rand = seeded(7);
    const out: BoxItem[] = [];
    let tries = 0;
    while (out.length < 70 && tries < 600) {
      tries++;
      const a = rand() * Math.PI * 2;
      const d = 190 + rand() * 360;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d - 60;
      if (inLake(x, z, 30)) continue;
      if (z > 40 && z < 100) continue; // keep the road clear
      const h = 8 + rand() * (rand() > 0.85 ? 60 : 26);
      const w = 18 + rand() * 30;
      const dd = 18 + rand() * 30;
      const shade = 0.62 + rand() * 0.12;
      const col = new THREE.Color().setRGB(shade, shade * 0.97, shade * 0.93).getStyle();
      out.push({ p: [x, h / 2, z], s: [w, h, dd], color: col });
    }
    return out;
  }, []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        roughness: 0.9,
        color: "#ffffff",
      }),
    [],
  );
  mat.color.set(lighting === "night" ? "#3a3f4a" : "#ffffff");
  return <InstancedBoxes items={items} material={mat} />;
}

function StreetLamps() {
  const lighting = useStore((s) => s.lighting);
  const lamps = SITE_PRESETS[lighting].lamps;
  const xs = useMemo(() => Array.from({ length: 22 }, (_, i) => -290 + i * 28), []);
  const poles = useMemo<BoxItem[]>(() => xs.map((x) => ({ p: [x, 3, 67] as [number, number, number], s: [0.25, 6, 0.25] })), [xs]);
  const poleMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2a2a2a", roughness: 0.6 }), []);
  return (
    <group>
      <InstancedBoxes items={poles} material={poleMat} />
      {xs.map((x) => (
        <mesh key={x} position={[x, 6.2, 67]}>
          <sphereGeometry args={[0.45, 10, 8]} />
          <meshStandardMaterial color="#fff1d0" emissive="#ffc77a" emissiveIntensity={lamps} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

export function Landscape() {
  const lighting = useStore((s) => s.lighting);
  const P = SITE_PRESETS[lighting];
  return (
    <group>
      {/* Ground */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[1400, 64]} />
        <meshStandardMaterial color={P.ground} roughness={1} />
      </mesh>
      {/* Lake */}
      <mesh rotation-x={-Math.PI / 2} position={[LAKE.x, 0.08, LAKE.z]} scale={[LAKE.rx, LAKE.rz, 1]}>
        <circleGeometry args={[1, 64]} />
        <meshStandardMaterial
          color={lighting === "night" ? "#0c1522" : lighting === "sunset" ? "#7d6a78" : "#4f7488"}
          roughness={0.08}
          metalness={0.6}
        />
      </mesh>
      {/* Main road + service road */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 67]} receiveShadow>
        <planeGeometry args={[1400, 16]} />
        <meshStandardMaterial color="#3b3b3d" roughness={0.95} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.06, 67]}>
        <planeGeometry args={[1400, 0.3]} />
        <meshStandardMaterial color="#d8cfb8" roughness={0.9} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.04, 40]} receiveShadow>
        <planeGeometry args={[150, 20]} />
        <meshStandardMaterial color="#b9ad98" roughness={0.95} />
      </mesh>
      {/* Site lawn */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 3]} receiveShadow>
        <planeGeometry args={[170, 90]} />
        <meshStandardMaterial color={lighting === "night" ? "#1f2a1c" : "#6f8a4f"} roughness={1} />
      </mesh>
      <Trees />
      <Context />
      <StreetLamps />
    </group>
  );
}
