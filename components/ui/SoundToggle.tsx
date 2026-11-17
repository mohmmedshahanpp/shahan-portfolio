"use client";

import { useEffect } from "react";
import { playSound } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { useStore } from "@/store/useStore";

const STORAGE_KEY = "portfolio:sound";

/** Opt-in UI sounds. The choice persists per browser. */
export function SoundToggle() {
  const sound = useStore((s) => s.sound);
  const setSound = useStore((s) => s.setSound);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "on") setSound(true);
    } catch {
      // Storage can be unavailable (private mode); sound just stays off.
    }
  }, [setSound]);

  const toggle = () => {
    const next = !sound;
    setSound(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    } catch {}
    playSound("click");
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={sound}
      aria-label={sound ? "Turn sound off" : "Turn sound on"}
      className="pointer-events-auto flex h-9 items-center gap-2.5 rounded-full border border-zinc-800 bg-zinc-950/60 px-3.5 backdrop-blur-md transition-colors hover:border-zinc-600"
    >
      <span aria-hidden className="flex h-3 items-end gap-[2px]">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("w-[2px] rounded-full bg-zinc-300", sound ? "animate-[eq_0.9s_ease-in-out_infinite]" : "h-[3px]")}
            style={sound ? { animationDelay: `${i * 0.12}s` } : undefined}
          />
        ))}
      </span>
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">{sound ? "On" : "Off"}</span>
    </button>
  );
}
