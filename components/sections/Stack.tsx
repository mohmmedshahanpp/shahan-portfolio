import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal } from "@/components/ui/Reveal";
import { StackControls } from "@/components/ui/StackControls";
import { skills, type SkillGroup } from "@/lib/content";

const GROUPS: SkillGroup[] = ["Frontend", "Backend", "DevOps"];

export function Stack() {
  return (
    <section id="stack" aria-labelledby="stack-title" className="relative min-h-[150svh] px-5 pt-[12svh] md:px-10">
      {/* Copy stays clear of the badges, and only the buttons capture the pointer. */}
      <div className="sticky top-24 max-w-md">
        <Eyebrow index="03" label="Toolkit" />
        <h2
          id="stack-title"
          className="mt-6 text-[clamp(2.75rem,6vw,5.25rem)] font-medium leading-[0.95] tracking-[-0.045em] text-zinc-50"
        >
          <Reveal>Tools of</Reveal>
          <Reveal delay={0.08}>the trade.</Reveal>
        </h2>
        <Reveal variant="fade" delay={0.15} as="div">
          <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-zinc-400">
            {skills.length} tools from my frontend, backend and DevOps work, as rigid bodies in a Rapier physics world
            compiled to WebAssembly. Go on, throw them around.
          </p>
        </Reveal>
        <StackControls />
      </div>
      <div className="sr-only">
        {GROUPS.map((group) => (
          <ul key={group} aria-label={group}>
            {skills
              .filter((skill) => skill.group === group)
              .map((skill) => (
                <li key={skill.name}>{skill.name}</li>
              ))}
          </ul>
        ))}
      </div>
    </section>
  );
}
