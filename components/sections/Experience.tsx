import { Eyebrow } from "@/components/ui/Eyebrow";
import { ExperienceList } from "@/components/ui/ExperienceList";
import { Reveal } from "@/components/ui/Reveal";

export function Experience() {
  return (
    <section id="experience" aria-labelledby="experience-title" className="relative px-5 pb-[18svh] pt-[22svh] md:px-10">
      <div className="readable-scrim pointer-events-auto max-w-xl">
        <Eyebrow index="02" label="Experience" />
        <h2
          id="experience-title"
          className="mt-6 text-[clamp(2.75rem,6vw,5.25rem)] font-medium leading-[0.95] tracking-[-0.045em] text-zinc-50"
        >
          <Reveal>The path</Reveal>
          <Reveal delay={0.08}>so far.</Reveal>
        </h2>
        <Reveal variant="fade" delay={0.15} as="div">
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-zinc-400">
            Two roles at Gitbitz Software since 2023, from integrating REST APIs to automating updates for an Electron
            ERP. The timeline draws itself as you arrive; scroll to travel it from today back to where it started, or
            click a span to jump there.
          </p>
        </Reveal>
      </div>
      <ExperienceList />
    </section>
  );
}
