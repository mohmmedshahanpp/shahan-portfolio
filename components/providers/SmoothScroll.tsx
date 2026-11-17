"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ReactLenis, useLenis, type LenisRef } from "lenis/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { transient, useStore } from "@/store/useStore";

gsap.registerPlugin(ScrollTrigger);

/** Freezes scrolling until the scene is ready and while a project is focused. */
function ScrollLock() {
  const lenis = useLenis();
  const ready = useStore((s) => s.ready);
  const focused = useStore((s) => s.activeProject !== null);
  useEffect(() => {
    if (!lenis) return;
    if (ready && !focused) lenis.start();
    else lenis.stop();
  }, [lenis, ready, focused]);
  return null;
}

/** Keeps ScrollTrigger in sync with Lenis' smoothed position. */
function ScrollTriggerSync() {
  useLenis(ScrollTrigger.update);
  return null;
}

/**
 * Lenis momentum scrolling, driven by GSAP's ticker instead of its own rAF.
 * The canvas renders from the same ticker (see components/canvas/Canvas),
 * so scroll, ScrollTrigger and the camera all advance in one frame.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);

  useEffect(() => {
    const update = (time: number) => {
      const lenis = lenisRef.current?.lenis;
      if (!lenis) return;
      lenis.raf(time * 1000);
      transient.scroll.velocity = lenis.velocity;
    };
    // Prioritized: scroll must update before the canvas renders this tick.
    gsap.ticker.add(update, false, true);
    gsap.ticker.lagSmoothing(0);
    return () => gsap.ticker.remove(update);
  }, []);

  return (
    <ReactLenis
      root
      ref={lenisRef}
      options={{ autoRaf: false, lerp: 0.09, anchors: true, respectReducedMotion: true }}
    >
      <ScrollTriggerSync />
      <ScrollLock />
      {children}
    </ReactLenis>
  );
}
