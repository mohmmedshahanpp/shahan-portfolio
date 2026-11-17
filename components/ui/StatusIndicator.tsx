import { LocalTime } from "./LocalTime";
import { experience } from "@/lib/content";

/** Current role pill with a live pulse and the owner's local time. */
export function StatusIndicator() {
  return (
    <div className="inline-flex items-center gap-3 whitespace-nowrap rounded-full border border-zinc-800/80 bg-zinc-950/60 py-1.5 pl-2.5 pr-3.5 font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400 backdrop-blur-md">
      <span className="relative flex size-2">
        <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/70" />
        <span className="relative size-2 rounded-full bg-emerald-400" />
      </span>
      <span>Now at {experience[0].company}</span>
      {/* The clock also lives in the footer, so phones drop it here to stay on one line. */}
      <span className="hidden items-center gap-3 sm:inline-flex">
        <span aria-hidden className="h-3 w-px bg-zinc-700" />
        <LocalTime />
      </span>
    </div>
  );
}
