"use client";
import { AdaptiveDpr, PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useState } from "react";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { Interior } from "./three/Interior";
import { SiteWorld } from "./three/SiteWorld";

export default function Experience() {
  const step = useStore((s) => s.step);
  const setReady = useStore((s) => s.setReady);
  const [dpr, setDpr] = useState(1.5);

  return (
    <Canvas
      shadows
      dpr={dpr}
      camera={{ fov: 35, near: 1, far: 6000, position: [35, 72, 265] }}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping }}
      onCreated={() => setTimeout(setReady, 400)}
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(Math.min(window.devicePixelRatio, 1.75))} />
      <AdaptiveDpr pixelated={false} />
      <Suspense fallback={null}>{step === "tour" ? <Interior /> : <SiteWorld />}</Suspense>
    </Canvas>
  );
}
