"use client";
import { Environment, Lightformer, Sky, Stars } from "@react-three/drei";
import { useStore, type Lighting } from "@/lib/store";

export const SITE_PRESETS: Record<
  Lighting,
  {
    sun: [number, number, number];
    sunColor: string;
    sunIntensity: number;
    hemiSky: string;
    hemiGround: string;
    hemi: number;
    fog: string;
    windows: number;
    env: number;
    ground: string;
    lamps: number;
  }
> = {
  day: {
    sun: [120, 160, 90],
    sunColor: "#fff3e0",
    sunIntensity: 2.6,
    hemiSky: "#d4e6ff",
    hemiGround: "#7a6a52",
    hemi: 0.9,
    fog: "#c9d6e0",
    windows: 0.0,
    env: 1,
    ground: "#7d8a5f",
    lamps: 0,
  },
  sunset: {
    sun: [-170, 38, 80],
    sunColor: "#ffbe86",
    sunIntensity: 2.0,
    hemiSky: "#f2d3bd",
    hemiGround: "#4a3a3a",
    hemi: 0.75,
    fog: "#d9ae96",
    windows: 0.55,
    env: 0.8,
    ground: "#76804f",
    lamps: 0.6,
  },
  night: {
    sun: [90, 140, -60],
    sunColor: "#8fa6ff",
    sunIntensity: 0.35,
    hemiSky: "#2a3655",
    hemiGround: "#0b0b10",
    hemi: 0.3,
    fog: "#0b0f1a",
    windows: 1.6,
    env: 0.25,
    ground: "#1d2219",
    lamps: 2.5,
  },
};

export function SiteLighting() {
  const lighting = useStore((s) => s.lighting);
  const P = SITE_PRESETS[lighting];
  return (
    <>
      {lighting === "night" ? (
        <>
          <color attach="background" args={["#070a12"]} />
          <Stars radius={900} depth={200} count={2500} factor={6} fade speed={0.3} />
        </>
      ) : (
        <Sky
          distance={3000}
          sunPosition={P.sun}
          turbidity={lighting === "sunset" ? 9 : 5}
          rayleigh={lighting === "sunset" ? 3 : 1.2}
          mieCoefficient={0.006}
          mieDirectionalG={0.85}
        />
      )}
      <fog attach="fog" args={[P.fog, 380, 1400]} />
      <hemisphereLight args={[P.hemiSky, P.hemiGround, P.hemi]} />
      <directionalLight
        position={P.sun}
        color={P.sunColor}
        intensity={P.sunIntensity}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-140}
        shadow-camera-right={140}
        shadow-camera-top={140}
        shadow-camera-bottom={-140}
        shadow-camera-near={1}
        shadow-camera-far={700}
        shadow-bias={-0.0004}
        shadow-normalBias={0.6}
      />
      <Environment key={lighting} resolution={256} frames={1} environmentIntensity={P.env}>
        <Lightformer form="rect" intensity={lighting === "night" ? 0.4 : 2} color={P.hemiSky} scale={[60, 20, 1]} position={[0, 40, -80]} />
        <Lightformer form="rect" intensity={lighting === "night" ? 0.2 : 1.2} color={P.sunColor} scale={[40, 10, 1]} position={[80, 20, 40]} rotation-y={-Math.PI / 2} />
        <Lightformer form="ring" intensity={lighting === "night" ? 0.3 : 1} color="#ffffff" scale={20} position={[-60, 50, 60]} />
        <Lightformer form="rect" intensity={0.6} color={P.hemiGround} scale={[200, 200, 1]} position={[0, -40, 0]} rotation-x={Math.PI / 2} />
      </Environment>
    </>
  );
}
