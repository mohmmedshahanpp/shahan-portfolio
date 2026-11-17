"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { site } from "@/lib/content";
import { useStore } from "@/store/useStore";

/** Never trap visitors behind the loader if the scene stalls. */
const MAX_WAIT_MS = 9000;

/**
 * Server-rendered cover shown until the 3D scene is ready, so first paint
 * is branded instead of blank. Asset progress comes from drei's <Loader />,
 * which docks along the bottom edge once the canvas chunk arrives.
 */
export function Preloader() {
  const ready = useStore((s) => s.ready);
  const setReady = useStore((s) => s.setReady);

  useEffect(() => {
    const timeout = setTimeout(setReady, MAX_WAIT_MS);
    return () => clearTimeout(timeout);
  }, [setReady]);

  return (
    <AnimatePresence>
      {!ready && (
        <motion.div
          key="preloader"
          id="preloader"
          role="status"
          aria-label="Loading"
          className="fixed inset-0 z-[60] flex flex-col justify-between bg-ink px-5 pb-12 pt-6 md:px-10"
          initial={{ clipPath: "inset(0% 0% 0% 0%)" }}
          exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
          transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="flex justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
            <span>{site.name}</span>
            <span>{site.role}</span>
          </div>
          <div>
            <p className="text-[clamp(3.75rem,11.5vw,10.5rem)] font-semibold leading-[0.84] tracking-[-0.065em] text-zinc-100">
              {site.name}
            </p>
            <div className="relative mt-8 h-px overflow-hidden bg-zinc-800">
              <span className="absolute inset-y-0 left-0 w-1/3 animate-[shimmer_1.4s_ease-in-out_infinite] bg-linear-to-r from-transparent via-accent to-transparent" />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
