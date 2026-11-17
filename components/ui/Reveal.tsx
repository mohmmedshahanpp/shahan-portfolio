"use client";

import { useRef, type ReactNode } from "react";
import { motion, useInView, useReducedMotion, type TargetAndTransition } from "framer-motion";
import { cn } from "@/lib/cn";
import { useStore } from "@/store/useStore";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

type RevealProps = {
  children: ReactNode;
  delay?: number;
  /** `ready`: play once the preloader leaves. `view`: play on first scroll into view. */
  trigger?: "ready" | "view";
  /** `mask`: line slides up out of a clip. `fade`: soft rise for blocks. */
  variant?: "mask" | "fade";
  as?: "div" | "span";
  className?: string;
};

/**
 * Entrance animation. Content is server-rendered (indexable) and only
 * offset visually until it plays. Reduced motion gets a plain fade.
 */
export function Reveal({ children, delay = 0, trigger = "view", variant = "mask", as = "span", className }: RevealProps) {
  const ready = useStore((s) => s.ready);
  const reducedMotion = useReducedMotion();
  // Observe the untransformed wrapper: the offset child sits outside its own
  // clip, so IntersectionObserver can't be trusted to report it as visible.
  const wrapper = useRef<HTMLElement | null>(null);
  const inView = useInView(wrapper, { once: true, margin: "0px 0px -12% 0px" });
  const play = trigger === "ready" ? ready : inView;

  const hidden: TargetAndTransition = reducedMotion
    ? { opacity: 0 }
    : variant === "mask"
      ? { y: "110%" }
      : { opacity: 0, y: 24 };
  const shown: TargetAndTransition = {
    y: 0,
    opacity: 1,
    transition: { duration: reducedMotion ? 0.4 : variant === "mask" ? 1.1 : 0.9, ease: EASE_OUT_EXPO, delay },
  };

  const motionProps = { "data-reveal": true, className: "block", initial: hidden, animate: play ? shown : hidden };
  // Padding keeps descenders from being cut off by the mask.
  const wrapperClass = cn("block", variant === "mask" && "overflow-hidden pb-[0.1em] mb-[-0.1em]", className);
  const attach = (element: HTMLElement | null) => {
    wrapper.current = element;
  };

  return as === "div" ? (
    <div ref={attach} className={wrapperClass}>
      <motion.div {...motionProps}>{children}</motion.div>
    </div>
  ) : (
    <>
      <span ref={attach} className={wrapperClass}>
        <motion.span {...motionProps}>{children}</motion.span>
      </span>
      {/* Lines are blocks, so without this crawlers and screen readers read "MohmmedShahanPP". */}{" "}
    </>
  );
}
