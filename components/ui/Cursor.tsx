"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { useStore, type CursorVariant } from "@/store/useStore";

type Variant = CursorVariant | "text";

const RING: Record<Variant, { size: number; fill: string; border: string; label?: string }> = {
  default: { size: 34, fill: "rgba(255,255,255,0)", border: "rgba(255,255,255,0.35)" },
  hover: { size: 58, fill: "rgba(255,90,31,0.12)", border: "rgba(255,90,31,0.9)" },
  view: { size: 88, fill: "rgba(255,90,31,1)", border: "rgba(255,90,31,1)", label: "View" },
  drag: { size: 76, fill: "rgba(244,244,245,0.95)", border: "rgba(244,244,245,0.95)", label: "Drag" },
  grabbing: { size: 52, fill: "rgba(244,244,245,1)", border: "rgba(244,244,245,1)" },
  text: { size: 0, fill: "rgba(255,255,255,0)", border: "rgba(255,255,255,0)" },
};

const INTERACTIVE = "[data-cursor], a, button, input, textarea, [role=button]";

/**
 * Cursor follower: an exact dot plus a spring-lagged ring that morphs per
 * context. DOM elements opt in with `data-cursor`; the 3D scene sets it
 * through the store. Mouse-only, and off for reduced motion.
 */
export function Cursor() {
  const sceneVariant = useStore((s) => s.cursor);
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [domVariant, setDomVariant] = useState<Variant | null>(null);

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const ringX = useSpring(x, { stiffness: 420, damping: 34, mass: 0.6 });
  const ringY = useSpring(y, { stiffness: 420, damping: 34, mass: 0.6 });

  useEffect(() => {
    const query = window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    const update = () => setEnabled(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    root.classList.add("has-custom-cursor");

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
    };
    const over = (e: PointerEvent) => {
      const target = e.target instanceof Element ? e.target.closest<HTMLElement>(INTERACTIVE) : null;
      if (!target) return setDomVariant(null);
      const isText = target.matches("input, textarea");
      setDomVariant(isText ? "text" : ((target.dataset.cursor as Variant | undefined) ?? "hover"));
    };
    const leave = () => setVisible(false);

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    root.addEventListener("pointerleave", leave);
    return () => {
      root.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      root.removeEventListener("pointerleave", leave);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  const variant = domVariant ?? sceneVariant;
  const ring = RING[variant];
  const showDot = variant === "default";

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[80]" style={{ opacity: visible ? 1 : 0 }}>
      <motion.div className="absolute left-0 top-0" style={{ x: ringX, y: ringY }}>
        <motion.div
          className="flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border"
          animate={{ width: ring.size, height: ring.size, backgroundColor: ring.fill, borderColor: ring.border }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
        >
          {ring.label && (
            <motion.span
              key={ring.label}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-950"
            >
              {ring.label}
            </motion.span>
          )}
        </motion.div>
      </motion.div>
      <motion.div className="absolute left-0 top-0 mix-blend-difference" style={{ x, y }}>
        <motion.div
          className="size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
          animate={{ scale: showDot ? 1 : 0 }}
          transition={{ duration: 0.2 }}
        />
      </motion.div>
    </div>
  );
}
