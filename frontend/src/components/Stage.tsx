"use client";
import dynamic from "next/dynamic";
import { useStore } from "@/lib/store";
import { ErrorBoundary } from "./ErrorBoundary";
import {
  BookingModal,
  Crumbs,
  FloorPanel,
  FloorPicker,
  Header,
  HeroCopy,
  LightingSwitch,
  Loader,
  PlanPanel,
  TourBar,
} from "./ui/Overlay";

const Experience = dynamic(() => import("./Experience"), { ssr: false });

export function Stage() {
  const step = useStore((s) => s.step);
  return (
    <section className={`stage stage--${step}`} aria-label="Interactive 3D model of AAROHA Residences">
      <div className="stage__canvas">
        <ErrorBoundary>
          <Experience />
        </ErrorBoundary>
      </div>
      <Header />
      <Crumbs />
      <HeroCopy />
      <FloorPicker />
      <FloorPanel />
      <PlanPanel />
      <TourBar />
      <div className="stage__bottom">
        <LightingSwitch />
      </div>
      <BookingModal />
      <Loader />
    </section>
  );
}
