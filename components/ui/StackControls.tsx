"use client";

import { Button } from "./Button";
import { playSound } from "@/lib/audio";
import { useStore } from "@/store/useStore";

/** Keyboard-accessible controls for the physics badges. */
export function StackControls() {
  const scatterBadges = useStore((s) => s.scatterBadges);
  const resetBadges = useStore((s) => s.resetBadges);

  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          scatterBadges();
          playSound("whoosh");
        }}
      >
        Scatter
      </Button>
      <Button variant="ghost" size="sm" onClick={resetBadges}>
        Reset
      </Button>
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
        <span className="pointer-coarse:hidden">Drag, fling or click the badges</span>
        <span className="hidden pointer-coarse:inline">Tap the badges</span>
      </p>
    </div>
  );
}
