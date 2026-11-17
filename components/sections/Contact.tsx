import { cacheLife } from "next/cache";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { ArrowUpRightIcon } from "@/components/ui/icons";
import { LocalTime } from "@/components/ui/LocalTime";
import { Reveal } from "@/components/ui/Reveal";
import { Terminal } from "@/components/ui/Terminal";
import { site } from "@/lib/content";

/** Cached at build time: under Cache Components, `new Date()` can't run during prerender uncached. */
async function CopyrightYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

export function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative flex min-h-[115svh] flex-col px-5 pt-[24svh] md:px-10">
      <div className="pointer-events-auto max-w-xl flex-1">
        <Eyebrow index="05" label="Contact" />
        <h2
          id="contact-title"
          className="mt-6 text-[clamp(2.75rem,6vw,5.25rem)] font-medium leading-[0.95] tracking-[-0.045em] text-zinc-50"
        >
          <Reveal>Let&apos;s build</Reveal>
          <Reveal delay={0.08}>something remarkable.</Reveal>
        </h2>
        <Reveal variant="fade" delay={0.15} as="div">
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-zinc-400">
            Questions, collaborations or just a hello. The terminal below is real: type, and watch the portal answer.
          </p>
          <a
            href={`mailto:${site.email}`}
            className="group mt-5 inline-flex items-center gap-2 font-mono text-[13px] text-zinc-200 underline decoration-zinc-700 underline-offset-[6px] transition-colors hover:decoration-accent"
          >
            {site.email}
            <ArrowUpRightIcon className="size-3.5 text-zinc-500 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px group-hover:text-zinc-200" />
          </a>
          <a
            href={`tel:${site.phone.replace(/\s/g, "")}`}
            className="mt-3 block w-fit font-mono text-[13px] text-zinc-200 underline decoration-zinc-700 underline-offset-[6px] transition-colors hover:decoration-accent"
          >
            {site.phone}
          </a>
        </Reveal>
        <div className="mt-10">
          <Terminal />
        </div>
      </div>

      <footer className="pointer-events-auto mt-24 flex flex-col gap-5 border-t border-zinc-800/80 py-8 font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500 md:flex-row md:items-center md:justify-between">
        <p>
          © <CopyrightYear /> {site.name}. Built with Next.js, React Three Fiber &amp; Rapier.
        </p>
        <ul className="flex gap-6">
          {site.socials.map((social) => (
            <li key={social.label}>
              <a href={social.href} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-zinc-100">
                {social.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="flex items-center gap-3">
          {site.location}
          <span aria-hidden className="h-3 w-px bg-zinc-700" />
          <LocalTime />
        </p>
      </footer>
    </section>
  );
}
