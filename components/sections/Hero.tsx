import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { site } from "@/lib/content";

export function Hero() {
  return (
    <section
      id="hero"
      aria-label="Introduction"
      className="relative flex min-h-svh flex-col justify-end px-5 pb-28 pt-28 md:justify-center md:px-10 md:pb-24"
    >
      <div className="pointer-events-auto max-w-3xl">
        <Reveal trigger="ready" variant="fade" delay={0.15} as="div">
          <StatusIndicator />
        </Reveal>
        {/* One masked line per name, so first and last name rise in sequence. */}
        <h1 className="mt-7 text-[clamp(3.75rem,11.5vw,10.5rem)] font-semibold leading-[0.84] tracking-[-0.065em] text-zinc-50">
          {site.name.split(" ").map((part, i) => (
            <Reveal key={part} trigger="ready" delay={0.25 + i * 0.08}>
              {part}
            </Reveal>
          ))}
        </h1>
        <p className="mt-6 text-[clamp(1.6rem,3.4vw,2.75rem)] font-medium leading-[1.05] tracking-[-0.035em] text-zinc-300">
          <Reveal trigger="ready" delay={0.42}>
            {site.role}
          </Reveal>
        </p>
        <Reveal trigger="ready" variant="fade" delay={0.66} as="div">
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-zinc-400">{site.intro}</p>
        </Reveal>
        <Reveal trigger="ready" variant="fade" delay={0.78} as="div">
          <div className="mt-9 flex flex-wrap gap-3">
            <Button href="#work" arrow>
              View selected work
            </Button>
            <Button href="#contact" variant="ghost">
              Get in touch
            </Button>
          </div>
        </Reveal>
      </div>

      <div
        aria-hidden
        className="absolute bottom-8 right-5 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500 md:right-10"
      >
        Scroll to explore
        <span className="relative h-10 w-px overflow-hidden bg-zinc-800">
          <span className="absolute inset-x-0 top-0 h-1/2 animate-[scroll-cue_1.8s_cubic-bezier(0.76,0,0.24,1)_infinite] bg-zinc-300" />
        </span>
      </div>
    </section>
  );
}
