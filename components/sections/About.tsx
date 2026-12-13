import { cacheLife } from "next/cache";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { PrincipleList } from "@/components/ui/PrincipleList";
import { Reveal } from "@/components/ui/Reveal";
import { experience, languages, site, yearsOfExperience } from "@/lib/content";

/** Cached like the footer year: under Cache Components, `new Date()` can't run during prerender uncached. */
async function YearsOfExperience() {
  "use cache";
  cacheLife("max");
  return yearsOfExperience(new Date());
}

export function About() {
  const facts = [
    { label: "Based in", value: site.location },
    {
      label: "Experience",
      value: (
        <>
          <YearsOfExperience />+ years, since {site.careerStart.slice(0, 4)}
        </>
      ),
    },
    { label: "Currently", value: `${experience[0].title}, ${experience[0].company}` },
    { label: "Languages", value: languages.map((language) => language.name).join(", ") },
  ];

  return (
    <section id="about" aria-labelledby="about-title" className="relative min-h-[160svh] px-5 pb-24 pt-[22svh] md:px-10">
      <div className="readable-scrim pointer-events-auto max-w-xl">
        <Eyebrow index="01" label="Profile" />
        <h2
          id="about-title"
          className="mt-6 text-[clamp(2.75rem,6vw,5.25rem)] font-medium leading-[0.95] tracking-[-0.045em] text-zinc-50"
        >
          <Reveal>Full stack,</Reveal>
          <Reveal delay={0.08}>layer by layer.</Reveal>
        </h2>
        <Reveal variant="fade" delay={0.15} as="div">
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-zinc-400">
            From reusable React and Next.js interfaces to Node.js APIs, MySQL databases and Electron desktop applications. Hover a layer of the
            monolith, or one below, to see what I bring to each.
          </p>
        </Reveal>
        <Reveal variant="fade" delay={0.22} as="div">
          <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-5">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">{fact.label}</dt>
                <dd className="mt-1.5 text-sm leading-snug text-zinc-200">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        <PrincipleList />
      </div>
    </section>
  );
}
