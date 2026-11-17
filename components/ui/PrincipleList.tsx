"use client";

import { useState } from "react";
import { playSound } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { principles } from "@/lib/content";
import { useStore } from "@/store/useStore";

/**
 * Principles mirrored by the monolith's exploded layers. Hover or focus
 * previews a layer in 3D; click pins it.
 */
export function PrincipleList() {
  const active = useStore((s) => s.activePrinciple);
  const setPrinciple = useStore((s) => s.setPrinciple);
  const [pinned, setPinned] = useState<number | null>(null);

  return (
    <ol className="pointer-events-auto mt-12 border-t border-zinc-800/80" onPointerLeave={() => setPrinciple(pinned)}>
      {principles.map((principle, i) => {
        const isActive = active === i;
        return (
          <li key={principle.layer} className="border-b border-zinc-800/80">
            <button
              type="button"
              aria-pressed={pinned === i}
              onPointerEnter={() => setPrinciple(i)}
              onFocus={() => setPrinciple(i)}
              onBlur={() => setPrinciple(pinned)}
              onClick={() => {
                const next = pinned === i ? null : i;
                setPinned(next);
                setPrinciple(next ?? i);
                playSound("tick");
              }}
              className="grid w-full grid-cols-[3.25rem_1fr] py-5 text-left"
            >
              <span className={cn("pt-1 font-mono text-xs transition-colors", isActive ? "text-accent" : "text-zinc-600")}>
                0{i + 1}
              </span>
              <span>
                <span className="flex items-baseline justify-between gap-4">
                  <span
                    className={cn(
                      "text-lg tracking-tight transition-colors duration-300 md:text-xl",
                      isActive ? "text-zinc-50" : "text-zinc-300",
                    )}
                  >
                    {principle.title}
                  </span>
                  <span className="hidden font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 sm:block">
                    {principle.layer}
                  </span>
                </span>
                <span
                  className={cn(
                    "mt-2 block max-w-md text-sm leading-relaxed transition-colors duration-300",
                    isActive ? "text-zinc-300" : "text-zinc-500",
                  )}
                >
                  {principle.body}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
