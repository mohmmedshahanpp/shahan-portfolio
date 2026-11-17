/** Section label, e.g. "01 — Philosophy". */
export function Eyebrow({ index, label }: { index: string; label: string }) {
  return (
    <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
      <span className="text-accent">{index}</span>
      <span aria-hidden className="h-px w-8 bg-zinc-700" />
      {label}
    </p>
  );
}
