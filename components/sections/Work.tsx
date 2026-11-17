import { Eyebrow } from "@/components/ui/Eyebrow";
import { ProjectList } from "@/components/ui/ProjectList";
import { Reveal } from "@/components/ui/Reveal";
import { projects } from "@/lib/content";
import { GALLERY } from "@/lib/world";

export function Work() {
  return (
    <section
      id="work"
      aria-labelledby="work-title"
      className="relative px-5 md:px-10"
      // The section stays pinned while the page scrolls one gallery step per project.
      style={{ height: `calc(100svh + ${(projects.length - 1) * GALLERY.step}svh)` }}
    >
      {/* Header top, cards bottom, the pedestals framed in between. */}
      <div className="sticky top-0 flex h-svh flex-col justify-between pb-6 pt-24 md:pb-8 md:pt-28">
        <div className="pointer-events-auto max-w-xl">
          <Eyebrow index="04" label="Selected work" />
          <h2
            id="work-title"
            className="mt-5 text-[clamp(2.5rem,6vw,5.25rem)] font-medium leading-[0.95] tracking-[-0.045em] text-zinc-50 md:mt-6"
          >
            <Reveal>Things I&apos;ve built.</Reveal>
          </h2>
          <Reveal variant="fade" delay={0.1} as="div">
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-zinc-400 md:mt-5">
              {projects.length} projects, each with its own sculpture. Scroll to walk the gallery, open one to fly
              into its showcase.
            </p>
          </Reveal>
        </div>
        <ProjectList />
      </div>
    </section>
  );
}
