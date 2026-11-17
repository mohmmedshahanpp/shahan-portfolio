"use client";

import { Suspense, useEffect, useState } from "react";
import { Canvas, advance } from "@react-three/fiber";
import { Loader, PerformanceMonitor, Preload } from "@react-three/drei";
import gsap from "gsap";
import { AgXToneMapping, setConsoleFunction } from "three";
import { Scene } from "./Scene";
import { CAMERA_FOV, PALETTE } from "@/lib/world";
import { transient, useStore, type Quality } from "@/store/useStore";

// R3F 9 constructs a THREE.Clock, which three r183+ deprecates with a console
// warning on every mount. Drop exactly that message; forward everything else.
setConsoleFunction((type, message, ...params) => {
  if (type === "warn" && message.startsWith("THREE.Clock:")) return;
  console[type](message, ...params);
});

/** Decided once, before the WebGL context exists (its attributes are fixed). */
function detectQuality(): Quality {
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  return coarsePointer || cores <= 4 || memory <= 4 ? "low" : "high";
}

/** Window-wide pointer in NDC, so the scene reacts even under DOM content. */
function usePointerTracking() {
  useEffect(() => {
    const { pointer } = transient;
    const move = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      pointer.active = true;
    };
    const release = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") pointer.active = false;
    };
    const leave = () => (pointer.active = false);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    window.addEventListener("pointercancel", release, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);
}

/**
 * One loop for everything: GSAP's ticker already drives Lenis and
 * ScrollTrigger (see SmoothScroll), so rendering from the same tick keeps
 * DOM scroll and camera in lockstep with no extra requestAnimationFrame.
 * With frameloop="never", `advance` expects seconds.
 */
function useUnifiedFrameloop() {
  useEffect(() => {
    const tick = (time: number) => advance(time);
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);
}

/** Mounted inside Suspense: runs once every asset above it has resolved. */
function ReadySignal() {
  const setReady = useStore((s) => s.setReady);
  useEffect(() => setReady(), [setReady]);
  return null;
}

export default function WebGLCanvas() {
  const [quality] = useState(detectQuality);
  // Device pixel ratio is clamped to 2, then scaled by the monitor's factor.
  const [maxDpr] = useState(() => Math.min(window.devicePixelRatio || 1, 2));
  const [initialFactor] = useState(() => (quality === "high" ? 1 : 0.5));
  const dprFor = (factor: number) => Math.round((1 + (maxDpr - 1) * factor) * 4) / 4;
  const [dpr, setDpr] = useState(() => dprFor(initialFactor));
  const setQuality = useStore((s) => s.setQuality);

  useEffect(() => setQuality(quality), [quality, setQuality]);
  usePointerTracking();
  useUnifiedFrameloop();

  return (
    <>
      <Canvas
        frameloop="never"
        dpr={dpr}
        camera={{ fov: CAMERA_FOV, near: 0.1, far: 140, position: [0, 3, 22] }}
        gl={{
          // The composer does its own MSAA on the high tier.
          antialias: quality === "low",
          powerPreference: "high-performance",
          stencil: false,
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = AgXToneMapping;
        }}
      >
        <color attach="background" args={[PALETTE.ink]} />
        <fog attach="fog" args={[PALETTE.ink, 18, 46]} />
        <PerformanceMonitor
          factor={initialFactor}
          flipflops={3}
          onChange={({ factor }) => setDpr(dprFor(factor))}
          onFallback={() => {
            setDpr(1);
            setQuality("low");
          }}
        >
          <Suspense fallback={null}>
            <Scene />
            <Preload all />
            <ReadySignal />
          </Suspense>
        </PerformanceMonitor>
      </Canvas>
      <Loader
        containerStyles={{
          position: "fixed",
          inset: "auto 0 0 0",
          top: "auto",
          height: "auto",
          display: "block",
          background: "transparent",
          zIndex: 70,
          pointerEvents: "none",
        }}
        innerStyles={{ width: "100%", height: 1, background: PALETTE.zinc800 }}
        barStyles={{ height: 1, background: PALETTE.accent }}
        dataStyles={{
          position: "absolute",
          left: 20,
          bottom: 14,
          margin: 0,
          fontFamily: "var(--font-geist-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          color: PALETTE.zinc400,
        }}
        dataInterpolation={(p) => `Loading assets ${p.toFixed(0)}%`}
      />
    </>
  );
}
