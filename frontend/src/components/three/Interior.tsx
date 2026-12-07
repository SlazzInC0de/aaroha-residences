"use client";
// 360° room tour. Rooms are built in real time from simple geometry, so they
// follow the day / sunset / night switch and need no panorama downloads.
import { Environment, Lightformer, OrbitControls, RoundedBox } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useStore, type Lighting, type RoomId } from "@/lib/store";
import { artTexture, fabricTexture, viewTexture, woodTexture } from "@/lib/textures";
import { Box } from "./primitives";

type V3 = [number, number, number];

const LIGHT: Record<
  Lighting,
  { amb: number; sun: number; sunColor: string; lamps: number; hemiSky: string; env: number }
> = {
  day: { amb: 0.55, sun: 2.4, sunColor: "#fff1dc", lamps: 0.15, hemiSky: "#e9f1ff", env: 0.9 },
  sunset: { amb: 0.32, sun: 2.0, sunColor: "#ffad6e", lamps: 0.9, hemiSky: "#ffd6b0", env: 0.6 },
  night: { amb: 0.24, sun: 0.0, sunColor: "#8899ff", lamps: 2.2, hemiSky: "#2b3450", env: 0.25 },
};

function useMaterials(lighting: Lighting) {
  return useMemo(() => {
    const wood = woodTexture("oak");
    wood.repeat.set(2.2, 2.2);
    const walnut = woodTexture("walnut");
    walnut.repeat.set(1, 1);
    return {
      wall: new THREE.MeshStandardMaterial({ color: "#ece6dc", roughness: 0.92 }),
      ceiling: new THREE.MeshStandardMaterial({ color: "#f6f2ec", roughness: 0.95 }),
      floor: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.45, metalness: 0.02 }),
      walnut: new THREE.MeshStandardMaterial({ map: walnut, roughness: 0.55 }),
      frame: new THREE.MeshStandardMaterial({ color: "#2b2724", roughness: 0.4, metalness: 0.6 }),
      brass: new THREE.MeshStandardMaterial({ color: "#c9a46a", roughness: 0.3, metalness: 0.9 }),
      sofa: new THREE.MeshStandardMaterial({ map: fabricTexture("#b9ab97", 4), roughness: 0.95 }),
      sage: new THREE.MeshStandardMaterial({ map: fabricTexture("#7c8a6e", 8), roughness: 0.95 }),
      rug: new THREE.MeshStandardMaterial({ map: fabricTexture("#8a6f5a", 2), roughness: 1 }),
      linen: new THREE.MeshStandardMaterial({ map: fabricTexture("#efe9df", 5), roughness: 0.95 }),
      duvet: new THREE.MeshStandardMaterial({ map: fabricTexture("#d8cbb6", 6), roughness: 0.95 }),
      marble: new THREE.MeshStandardMaterial({ color: "#efebe6", roughness: 0.15, metalness: 0.05 }),
      cabinet: new THREE.MeshStandardMaterial({ color: "#3f4a43", roughness: 0.55 }),
      glass: new THREE.MeshStandardMaterial({
        color: "#dfeef5",
        transparent: true,
        opacity: 0.08,
        roughness: 0.02,
        metalness: 0.2,
        depthWrite: false,
      }),
      leaf: new THREE.MeshStandardMaterial({ color: "#4d6b3c", roughness: 0.9, flatShading: true }),
      pot: new THREE.MeshStandardMaterial({ color: "#c7bcae", roughness: 0.8 }),
      black: new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.25, metalness: 0.3 }),
      art1: new THREE.MeshStandardMaterial({ map: artTexture(3, ["#e7dccb", "#c8792c", "#2f3b3a", "#d9b48a"]), roughness: 0.9 }),
      art2: new THREE.MeshStandardMaterial({ map: artTexture(9, ["#ece4d6", "#5b4632", "#a8b6a0", "#c86a4a"]), roughness: 0.9 }),
      sheer: new THREE.MeshStandardMaterial({ color: "#f5f0e6", transparent: true, opacity: 0.55, roughness: 1, side: THREE.DoubleSide }),
      view: new THREE.MeshBasicMaterial({ map: viewTexture(lighting), toneMapped: false }),
    };
  }, [lighting]);
}
type Mats = ReturnType<typeof useMaterials>;

function Glow({ p, r = 0.12, intensity, color = "#ffd9a0" }: { p: V3; r?: number; intensity: number; color?: string }) {
  return (
    <mesh position={p}>
      <sphereGeometry args={[r, 16, 12]} />
      <meshStandardMaterial color="#fff4e0" emissive={color} emissiveIntensity={0.4 + intensity} toneMapped={false} />
    </mesh>
  );
}

function Plant({ p, m, s = 1 }: { p: V3; m: Mats; s?: number }) {
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 0.25, 0]} material={m.pot} castShadow>
        <cylinderGeometry args={[0.22, 0.17, 0.5, 20]} />
      </mesh>
      {[
        [0, 0.95, 0, 0.42],
        [0.18, 1.25, 0.08, 0.3],
        [-0.15, 1.15, -0.1, 0.32],
        [0.05, 1.5, -0.05, 0.25],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} material={m.leaf} castShadow>
          <icosahedronGeometry args={[r, 0]} />
        </mesh>
      ))}
    </group>
  );
}

/** Floor-to-ceiling glazing on one wall with the city view behind it. */
function WindowWall({ width, height, z, m }: { width: number; height: number; z: number; m: Mats }) {
  const mullions = Math.round(width / 1.5);
  return (
    <group>
      {Array.from({ length: mullions + 1 }, (_, i) => (
        <Box key={i} p={[-width / 2 + (i * width) / mullions, height / 2, z]} s={[0.06, height, 0.1]} m={m.frame} cast={false} />
      ))}
      <Box p={[0, height - 0.04, z]} s={[width, 0.08, 0.12]} m={m.frame} cast={false} />
      <Box p={[0, 0.04, z]} s={[width, 0.08, 0.12]} m={m.frame} cast={false} />
      <mesh position={[0, height / 2, z]} material={m.glass}>
        <planeGeometry args={[width, height]} />
      </mesh>
      {/* Balcony slab and glass rail outside */}
      <Box p={[0, -0.1, z - 0.9]} s={[width, 0.2, 1.8]} c="#d9d2c6" />
      <mesh position={[0, 0.55, z - 1.78]} material={m.glass}>
        <planeGeometry args={[width, 1.1]} />
      </mesh>
      <Box p={[0, 1.1, z - 1.78]} s={[width, 0.05, 0.06]} m={m.brass} cast={false} />
      {/* The view */}
      <mesh position={[0, 17, z - 60]} material={m.view}>
        <planeGeometry args={[260, 130]} />
      </mesh>
    </group>
  );
}

function Shell({ w, d, h, m, windowZ }: { w: number; d: number; h: number; m: Mats; windowZ: number }) {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} material={m.floor} receiveShadow>
        <planeGeometry args={[w, d]} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, h, 0]} material={m.ceiling}>
        <planeGeometry args={[w, d]} />
      </mesh>
      {/* Side and back walls */}
      <Box p={[-w / 2 - 0.05, h / 2, 0]} s={[0.1, h, d]} m={m.wall} cast={false} />
      <Box p={[w / 2 + 0.05, h / 2, 0]} s={[0.1, h, d]} m={m.wall} cast={false} />
      <Box p={[0, h / 2, d / 2 + 0.05]} s={[w, h, 0.1]} m={m.wall} cast={false} />
      {/* Skirting */}
      <Box p={[-w / 2 + 0.01, 0.05, 0]} s={[0.02, 0.1, d]} m={m.walnut} cast={false} />
      <Box p={[w / 2 - 0.01, 0.05, 0]} s={[0.02, 0.1, d]} m={m.walnut} cast={false} />
      <Box p={[0, 0.05, d / 2 - 0.01]} s={[w, 0.1, 0.02]} m={m.walnut} cast={false} />
      <WindowWall width={w} height={h} z={windowZ} m={m} />
    </group>
  );
}

function CoveLight({ w, d, h, intensity }: { w: number; d: number; h: number; intensity: number }) {
  const mat = (
    <meshStandardMaterial color="#fff2d6" emissive="#ffcf8a" emissiveIntensity={0.2 + intensity * 0.6} toneMapped={false} />
  );
  return (
    <group position={[0, h - 0.25, 0]}>
      <mesh position={[-w / 2 + 0.6, 0, 0]}>
        <boxGeometry args={[0.04, 0.04, d - 1.2]} />
        {mat}
      </mesh>
      <mesh position={[w / 2 - 0.6, 0, 0]}>
        <boxGeometry args={[0.04, 0.04, d - 1.2]} />
        {mat}
      </mesh>
      <mesh position={[0, 0, d / 2 - 0.6]}>
        <boxGeometry args={[w - 1.2, 0.04, 0.04]} />
        {mat}
      </mesh>
      {/* Drop ceiling edge */}
      <Box p={[0, 0.08, d / 2 - 0.3]} s={[w, 0.18, 0.6]} c="#f3eee6" cast={false} />
      <Box p={[-w / 2 + 0.3, 0.08, 0]} s={[0.6, 0.18, d]} c="#f3eee6" cast={false} />
      <Box p={[w / 2 - 0.3, 0.08, 0]} s={[0.6, 0.18, d]} c="#f3eee6" cast={false} />
    </group>
  );
}

function Chair({ p, ry, m }: { p: V3; ry: number; m: Mats }) {
  return (
    <group position={p} rotation-y={ry}>
      <RoundedBox args={[0.46, 0.08, 0.46]} radius={0.03} position={[0, 0.47, 0]} material={m.sofa} castShadow />
      <RoundedBox args={[0.46, 0.5, 0.06]} radius={0.03} position={[0, 0.76, -0.21]} material={m.sofa} castShadow />
      {[
        [-0.2, -0.2],
        [0.2, -0.2],
        [-0.2, 0.2],
        [0.2, 0.2],
      ].map(([x, z], i) => (
        <Box key={i} p={[x, 0.22, z]} s={[0.035, 0.44, 0.035]} m={m.walnut} />
      ))}
    </group>
  );
}

function LivingKitchen({ m, L }: { m: Mats; L: (typeof LIGHT)[Lighting] }) {
  const W = 9;
  const D = 7;
  const H = 3.2;
  return (
    <group>
      <Shell w={W} d={D} h={H} m={m} windowZ={-D / 2} />
      <CoveLight w={W} d={D} h={H} intensity={L.lamps} />

      {/* Living zone: TV wall on the left */}
      <Box p={[-W / 2 + 0.03, H / 2, -0.6]} s={[0.06, H, 3.8]} m={m.walnut} cast={false} />
      <Box p={[-W / 2 + 0.3, 0.25, -0.6]} s={[0.45, 0.42, 2.8]} m={m.walnut} />
      <Box p={[-W / 2 + 0.1, 1.5, -0.6]} s={[0.05, 0.95, 1.65]} m={m.black} />
      <mesh rotation-x={-Math.PI / 2} position={[-2.3, 0.012, -0.6]} material={m.rug} receiveShadow>
        <planeGeometry args={[3.4, 2.8]} />
      </mesh>
      {/* L-shaped sofa facing the TV */}
      <group position={[-0.9, 0, -0.6]}>
        <RoundedBox args={[1.0, 0.42, 2.9]} radius={0.06} position={[0, 0.21, 0]} material={m.sofa} castShadow receiveShadow />
        <RoundedBox args={[0.26, 0.82, 2.9]} radius={0.08} position={[0.42, 0.45, 0]} material={m.sofa} castShadow />
        <RoundedBox args={[1.9, 0.42, 1.0]} radius={0.06} position={[-0.45, 0.21, 1.95]} material={m.sofa} castShadow />
        <RoundedBox args={[1.9, 0.82, 0.26]} radius={0.08} position={[-0.45, 0.45, 2.33]} material={m.sofa} castShadow />
        {[-0.8, 0, 0.8].map((z) => (
          <RoundedBox key={z} args={[0.7, 0.14, 0.78]} radius={0.06} position={[-0.05, 0.48, z]} material={m.linen} castShadow />
        ))}
        <RoundedBox args={[0.16, 0.42, 0.42]} radius={0.06} position={[0.22, 0.68, -1.0]} rotation-z={0.2} material={m.sage} />
        <RoundedBox args={[0.16, 0.42, 0.42]} radius={0.06} position={[0.22, 0.68, 0.5]} rotation-z={0.2} material={m.sage} />
      </group>
      {/* Coffee table */}
      <mesh position={[-2.4, 0.36, -0.6]} material={m.marble} castShadow receiveShadow>
        <cylinderGeometry args={[0.6, 0.6, 0.05, 40]} />
      </mesh>
      <mesh position={[-2.4, 0.17, -0.6]} material={m.brass} castShadow>
        <cylinderGeometry args={[0.35, 0.42, 0.33, 30]} />
      </mesh>
      {/* Floor lamp */}
      <group position={[-1.0, 0, -2.6]}>
        <Box p={[0, 0.8, 0]} s={[0.03, 1.6, 0.03]} m={m.brass} />
        <mesh position={[0, 1.7, 0]} castShadow>
          <coneGeometry args={[0.28, 0.32, 24, 1, true]} />
          <meshStandardMaterial color="#efe4cf" emissive="#ffcf8a" emissiveIntensity={L.lamps * 0.6} side={THREE.DoubleSide} />
        </mesh>
        {L.lamps > 0.3 && <pointLight position={[0, 1.6, 0]} intensity={L.lamps * 2.2} distance={6} color="#ffc98a" />}
      </group>
      <Plant p={[-4.0, 0, -3.0]} m={m} s={1.25} />
      <Plant p={[3.9, 0, -3.0]} m={m} s={1.1} />

      {/* Dining */}
      <group position={[0.9, 0, 1.7]}>
        <Box p={[0, 0.74, 0]} s={[2.0, 0.05, 1.0]} m={m.marble} />
        <Box p={[-0.75, 0.36, 0]} s={[0.08, 0.72, 0.8]} m={m.walnut} />
        <Box p={[0.75, 0.36, 0]} s={[0.08, 0.72, 0.8]} m={m.walnut} />
        {[-0.6, 0, 0.6].map((x) => (
          <group key={x}>
            <Chair p={[x, 0, -0.75]} ry={0} m={m} />
            <Chair p={[x, 0, 0.75]} ry={Math.PI} m={m} />
          </group>
        ))}
        <Box p={[0, 2.8, 0]} s={[0.01, 0.8, 0.01]} c="#222" cast={false} />
        <mesh position={[0, 2.4, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 0.06, 40]} />
          <meshStandardMaterial color="#c9a46a" metalness={0.8} roughness={0.3} emissive="#ffcf8a" emissiveIntensity={L.lamps * 0.5} />
        </mesh>
        {L.lamps > 0.3 && <pointLight position={[0, 1.8, 0]} intensity={L.lamps * 2.5} distance={5} color="#ffd29a" />}
      </group>

      {/* Kitchen on the right wall */}
      <group position={[W / 2, 0, -0.4]}>
        <Box p={[-0.32, 0.44, 0]} s={[0.62, 0.88, 5.6]} m={m.cabinet} />
        <Box p={[-0.33, 0.9, 0]} s={[0.66, 0.04, 5.7]} m={m.marble} />
        <Box p={[-0.02, 1.3, 0]} s={[0.03, 0.76, 5.6]} m={m.marble} cast={false} />
        <Box p={[-0.2, 2.15, -0.5]} s={[0.38, 0.8, 4.2]} m={m.cabinet} />
        <Box p={[-0.38, 1.64, -0.5]} s={[0.02, 0.03, 4.0]} c="#ffe2b0" emissive="#ffd08a" emissiveIntensity={0.6 + L.lamps * 0.4} cast={false} />
        <Box p={[-0.38, 1.0, 1.2]} s={[0.2, 0.08, 0.6]} m={m.black} />
        {/* Tall fridge unit */}
        <Box p={[-0.36, 1.1, 2.55]} s={[0.72, 2.2, 0.9]} m={m.cabinet} />
        {/* Handles */}
        {[-2.2, -1.4, -0.6, 0.2, 1.0, 1.8].map((z) => (
          <Box key={z} p={[-0.64, 0.75, z]} s={[0.02, 0.02, 0.3]} m={m.brass} cast={false} />
        ))}
      </group>
      {/* Island with stools */}
      <group position={[2.7, 0, -0.9]}>
        <Box p={[0, 0.45, 0]} s={[1.0, 0.9, 2.6]} m={m.cabinet} />
        <Box p={[-0.05, 0.93, 0]} s={[1.15, 0.06, 2.75]} m={m.marble} />
        {[-0.8, 0, 0.8].map((z) => (
          <group key={z} position={[-0.85, 0, z]}>
            <mesh position={[0, 0.66, 0]} material={m.sofa} castShadow>
              <cylinderGeometry args={[0.2, 0.2, 0.07, 24]} />
            </mesh>
            <Box p={[0, 0.32, 0]} s={[0.04, 0.64, 0.04]} m={m.brass} />
          </group>
        ))}
        {[-0.7, 0.7].map((z) => (
          <group key={z}>
            <Box p={[0, 2.55, z]} s={[0.01, 1.3, 0.01]} c="#222" cast={false} />
            <Glow p={[0, 1.88, z]} r={0.13} intensity={L.lamps} />
          </group>
        ))}
        {L.lamps > 0.3 && <pointLight position={[0, 1.7, 0]} intensity={L.lamps * 2} distance={5} color="#ffd29a" />}
      </group>

      {/* Entry wall with art */}
      <mesh position={[-1.6, 1.7, D / 2 - 0.035]} rotation-y={Math.PI} material={m.art1}>
        <planeGeometry args={[1.2, 1.5]} />
      </mesh>
      <Box p={[-1.6, 1.7, D / 2 - 0.01]} s={[1.3, 1.6, 0.02]} m={m.frame} cast={false} />
      <Box p={[-3.6, 1.1, D / 2 - 0.03]} s={[1.0, 2.2, 0.04]} m={m.walnut} cast={false} />
      <Box p={[-3.25, 1.1, D / 2 - 0.07]} s={[0.03, 0.3, 0.03]} m={m.brass} cast={false} />
      <Box p={[1.2, 0.4, D / 2 - 0.25]} s={[2.2, 0.8, 0.4]} m={m.walnut} />
      <Plant p={[0.3, 0.8, D / 2 - 0.25]} m={m} s={0.55} />
      <mesh position={[1.7, 1.15, D / 2 - 0.25]}>
        <sphereGeometry args={[0.16, 20, 14]} />
        <meshStandardMaterial color="#d8cbb6" roughness={0.4} />
      </mesh>
    </group>
  );
}

function Bedroom({ m, L }: { m: Mats; L: (typeof LIGHT)[Lighting] }) {
  const W = 5.4;
  const D = 5.6;
  const H = 3.1;
  return (
    <group>
      <Shell w={W} d={D} h={H} m={m} windowZ={-D / 2} />
      <CoveLight w={W} d={D} h={H} intensity={L.lamps} />
      {/* Upholstered headboard wall on the left */}
      <Box p={[-W / 2 + 0.04, H / 2, 0.2]} s={[0.08, H, 3.4]} m={m.walnut} cast={false} />
      <RoundedBox args={[0.14, 1.2, 2.4]} radius={0.05} position={[-W / 2 + 0.15, 0.95, 0.2]} material={m.sage} />
      {/* Bed */}
      <group position={[-1.45, 0, 0.2]}>
        <Box p={[0, 0.16, 0]} s={[2.15, 0.32, 1.95]} m={m.walnut} />
        <RoundedBox args={[2.0, 0.26, 1.85]} radius={0.08} position={[0, 0.45, 0]} material={m.linen} castShadow receiveShadow />
        <RoundedBox args={[1.35, 0.1, 1.95]} radius={0.05} position={[0.36, 0.6, 0]} material={m.duvet} castShadow />
        <RoundedBox args={[0.32, 0.08, 1.95]} radius={0.04} position={[0.55, 0.66, 0]} material={m.sage} />
        {[-0.45, 0.45].map((z) => (
          <RoundedBox key={z} args={[0.42, 0.16, 0.68]} radius={0.07} position={[-0.72, 0.66, z]} rotation-z={0.3} material={m.linen} castShadow />
        ))}
      </group>
      {/* Bedside tables and lamps */}
      {[-1.35, 1.75].map((z) => (
        <group key={z} position={[-W / 2 + 0.45, 0, z]}>
          <Box p={[0, 0.25, 0]} s={[0.5, 0.5, 0.45]} m={m.walnut} />
          <mesh position={[0, 0.72, 0]}>
            <cylinderGeometry args={[0.16, 0.2, 0.3, 24]} />
            <meshStandardMaterial color="#f3e9d6" emissive="#ffcf8a" emissiveIntensity={L.lamps * 0.7} />
          </mesh>
          <Box p={[0, 0.54, 0]} s={[0.04, 0.1, 0.04]} m={m.brass} cast={false} />
          {L.lamps > 0.3 && <pointLight position={[0.2, 0.9, 0]} intensity={L.lamps * 1.2} distance={3.5} color="#ffc98a" />}
        </group>
      ))}
      {/* Art above the bed */}
      <mesh position={[-W / 2 + 0.1, 2.3, 0.2]} rotation-y={Math.PI / 2} material={m.art2}>
        <planeGeometry args={[1.6, 0.7]} />
      </mesh>
      {/* Wardrobe on the right */}
      <group position={[W / 2 - 0.32, 0, 0.6]}>
        <Box p={[0, 1.3, 0]} s={[0.6, 2.6, 3.4]} m={m.walnut} />
        {[-1.13, -0.38, 0.38, 1.13].map((z) => (
          <Box key={z} p={[-0.31, 1.3, z]} s={[0.01, 2.5, 0.72]} c="#5c4636" cast={false} />
        ))}
        {[-0.75, 0.75].map((z) => (
          <Box key={z} p={[-0.33, 1.3, z]} s={[0.02, 0.6, 0.02]} m={m.brass} cast={false} />
        ))}
      </group>
      {/* Reading corner by the window */}
      <group position={[1.4, 0, -1.8]} rotation-y={-0.6}>
        <RoundedBox args={[0.8, 0.4, 0.8]} radius={0.08} position={[0, 0.25, 0]} material={m.sofa} castShadow />
        <RoundedBox args={[0.8, 0.6, 0.18]} radius={0.08} position={[0, 0.62, 0.32]} material={m.sofa} castShadow />
      </group>
      <Plant p={[-W / 2 + 0.45, 0, -D / 2 + 0.5]} m={m} s={1.0} />
      <mesh rotation-x={-Math.PI / 2} position={[-0.9, 0.012, 0.2]} material={m.rug} receiveShadow>
        <planeGeometry args={[2.6, 3.0]} />
      </mesh>
      {/* Sheer curtains */}
      {[-W / 2 + 0.45, W / 2 - 0.45].map((x) => (
        <mesh key={x} position={[x, H / 2, -D / 2 + 0.18]} material={m.sheer}>
          <planeGeometry args={[0.9, H - 0.1]} />
        </mesh>
      ))}
      {/* Door on the entry wall */}
      <Box p={[1.2, 1.1, D / 2 - 0.03]} s={[1.0, 2.2, 0.04]} m={m.walnut} cast={false} />
    </group>
  );
}

function TourCamera({ room }: { room: RoomId }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useEffect(() => {
    const prevFov = camera.fov;
    camera.fov = window.innerWidth < 760 ? 82 : 68;
    camera.near = 0.05;
    camera.updateProjectionMatrix();
    return () => {
      camera.fov = prevFov;
      camera.near = 1;
      camera.updateProjectionMatrix();
    };
  }, [camera]);
  const pos: V3 = room === "living" ? [0.1, 1.6, 0.5] : [0.6, 1.55, 0.7];
  useEffect(() => {
    camera.position.set(...pos);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, camera]);
  // Living looks at the window; bedroom turns a little left so the bed is in view.
  const target: V3 = room === "living" ? [pos[0], pos[1], pos[2] - 0.01] : [pos[0] - 0.006, pos[1] - 0.001, pos[2] - 0.008];
  return (
    <OrbitControls
      key={room}
      makeDefault
      target={target}
      enableZoom={false}
      enablePan={false}
      rotateSpeed={-0.35}
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={Math.PI * 0.28}
      maxPolarAngle={Math.PI * 0.72}
    />
  );
}

export function Interior() {
  const lighting = useStore((s) => s.lighting);
  const room = useStore((s) => s.room);
  const m = useMaterials(lighting);
  const L = LIGHT[lighting];
  const sunPos: V3 = lighting === "sunset" ? [-6, 3, -10] : [3, 8, -9];
  return (
    <>
      <color attach="background" args={["#0d0c0b"]} />
      <TourCamera room={room} />
      <ambientLight intensity={L.amb} />
      <hemisphereLight args={[L.hemiSky, "#5b4a3a", L.amb]} />
      {L.sun > 0 && (
        <directionalLight
          position={sunPos}
          intensity={L.sun}
          color={L.sunColor}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-7}
          shadow-camera-right={7}
          shadow-camera-top={7}
          shadow-camera-bottom={-7}
          shadow-bias={-0.0005}
        />
      )}
      <Environment key={lighting} resolution={128} frames={1} environmentIntensity={L.env}>
        <Lightformer form="rect" intensity={2} color={L.hemiSky} scale={[10, 4, 1]} position={[0, 2, -8]} />
        <Lightformer form="rect" intensity={1} color="#ffd8a8" scale={[6, 1, 1]} position={[0, 5, 0]} rotation-x={Math.PI / 2} />
      </Environment>
      {room === "living" ? <LivingKitchen m={m} L={L} /> : <Bedroom m={m} L={L} />}
    </>
  );
}
