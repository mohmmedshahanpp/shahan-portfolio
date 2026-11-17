"use client";

import { useEffect, type ReactNode } from "react";
import { useLenis } from "lenis/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRightIcon, StarIcon } from "./icons";
import { Reveal } from "./Reveal";
import { playSound } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { certifications, education, experience, projects } from "@/lib/content";
import { formatMonth, formatSpan } from "@/lib/format";
import { useStore } from "@/store/useStore";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Chapters are each role, then education. The 3D timeline mirrors them. */
const CHAPTERS = experience.length + 1;
const chapterId = (index: number) => `chapter-${index}`;

const Meta = ({ children }: { children: ReactNode }) => (
  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
    {children}
  </p>
);

const Divider = () => <span aria-hidden className="h-3 w-px bg-zinc-700" />;

function Chapter({ index, active, children }: { index: number; active: boolean; children: ReactNode }) {
  // Phones stack the copy under the timeline, so a tall gap lets the previous
  // card clear the rail before the next chapter takes over.
  return (
    <li id={chapterId(index)} className="pb-[44svh] md:min-h-[72svh] md:pb-16">
      <Reveal variant="fade" as="div">
        <article
          className={cn(
            "pointer-events-auto max-w-xl rounded-2xl border bg-zinc-950/60 p-6 backdrop-blur-md transition-[opacity,border-color] duration-700 hover:opacity-100 md:p-7",
            active ? "border-zinc-700 opacity-100" : "border-zinc-800/70 opacity-50",
          )}
        >
          {children}
        </article>
      </Reveal>
    </li>
  );
}

/**
 * Roles and education as scroll chapters. The chapter crossing the reading
 * line becomes active, which flies the camera along the 3D timeline; clicking
 * a span on the timeline scrolls back here.
 */
export function ExperienceList() {
  const active = useStore((s) => s.activeChapter);
  const setChapter = useStore((s) => s.setChapter);
  const openProject = useStore((s) => s.openProject);
  const lenis = useLenis();

  useGSAP(() => {
    for (let i = 0; i < CHAPTERS; i++) {
      ScrollTrigger.create({
        trigger: `#${chapterId(i)}`,
        start: "top 60%",
        end: "bottom 60%",
        onToggle: (self) => {
          if (self.isActive) setChapter(i);
        },
      });
    }
  }, []);

  useEffect(
    () =>
      useStore.subscribe(
        (s) => s.chapterRequest,
        (request) => {
          if (!request) return;
          lenis?.scrollTo(`#${chapterId(request.index)}`, { offset: -window.innerHeight * 0.3, duration: 1.4 });
        },
      ),
    [lenis],
  );

  return (
    <ol className="mt-16 md:mt-24">
      {experience.map((role, i) => {
        const current = !role.end;
        // Content edits can leave references to projects that are no longer listed.
        const projectIndices = (role.projects ?? [])
          .map((id) => projects.findIndex((project) => project.id === id))
          .filter((index) => index >= 0);
        return (
          <Chapter key={role.id} index={i} active={active === i}>
            <header>
              <Meta>
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    current ? "animate-pulse bg-emerald-400" : active === i ? "bg-accent" : "bg-zinc-600",
                  )}
                />
                {formatSpan(role.start, role.end)}
                {role.location && (
                  <>
                    <Divider />
                    {role.location}
                  </>
                )}
              </Meta>
              <h3 className="mt-4 text-2xl font-medium tracking-[-0.03em] text-zinc-50 md:text-[1.75rem]">
                {role.title}
              </h3>
              <p className="mt-1 text-[15px] text-zinc-400">{role.company}</p>
            </header>

            <ul className="mt-5 space-y-2.5">
              {role.highlights.map((highlight) => (
                <li
                  key={highlight}
                  className="relative pl-5 text-sm leading-relaxed text-zinc-400 before:absolute before:left-0 before:top-[0.68em] before:h-px before:w-2.5 before:bg-zinc-600"
                >
                  {highlight}
                </li>
              ))}
            </ul>

            {projectIndices.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">Projects</span>
                {projectIndices.map((index) => {
                  const project = projects[index];
                  return (
                    <button
                      key={project.id}
                      type="button"
                      data-cursor="view"
                      onClick={() => {
                        openProject(index);
                        playSound("whoosh");
                      }}
                      className="group inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/50 px-3 py-1.5 text-[13px] text-zinc-200 transition-colors hover:border-zinc-600 hover:text-white"
                    >
                      <span className="size-1.5 rounded-full" style={{ background: project.color }} />
                      {project.title}
                      <ArrowUpRightIcon className="size-3 text-zinc-500 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px group-hover:text-zinc-200" />
                    </button>
                  );
                })}
              </div>
            )}

            {role.honors?.map((honor) => (
              <div
                key={honor.title}
                className="mt-6 flex gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 px-4 py-3"
              >
                <StarIcon className="mt-0.5 size-3.5 shrink-0 text-amber-300" />
                <p className="text-sm leading-relaxed text-zinc-300">
                  <span className="font-medium text-zinc-100">{honor.title}</span>
                  <span className="text-zinc-500"> · {formatMonth(honor.date)}</span>
                  <span className="mt-1 block text-zinc-400">{honor.note}</span>
                </p>
              </div>
            ))}
          </Chapter>
        );
      })}

      <Chapter index={experience.length} active={active === experience.length}>
        <header>
          <Meta>
            <span className={cn("size-1.5 rounded-full", active === experience.length ? "bg-accent" : "bg-zinc-600")} />
            Academic background
          </Meta>
          <h3 className="mt-4 text-2xl font-medium tracking-[-0.03em] text-zinc-50 md:text-[1.75rem]">Education</h3>
        </header>
        <ul className="mt-5 space-y-4">
          {education.map((study) => (
            <li key={study.qualification}>
              <p className="text-[15px] text-zinc-100">{study.qualification}</p>
              <p className="mt-0.5 text-sm text-zinc-500">
                {study.school}
                {study.board && ` · ${study.board}`}
                {study.start !== undefined && study.end !== undefined && ` · ${study.start}–${study.end}`}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">Certifications</p>
        <ul className="mt-3 space-y-3">
          {certifications.map((certificate) => (
            <li key={certificate.title}>
              <p className="text-sm text-zinc-200">{certificate.title}</p>
              {(certificate.issuer || certificate.platform || certificate.date || certificate.credentialId) && (
                <p className="mt-0.5 text-[13px] text-zinc-500">
                  {[certificate.issuer, certificate.platform, certificate.date && formatMonth(certificate.date)]
                    .filter(Boolean)
                    .join(" · ")}
                  {certificate.credentialId && (
                    <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-zinc-600">
                      ID {certificate.credentialId}
                    </span>
                  )}
                </p>
              )}
            </li>
          ))}
        </ul>
      </Chapter>
    </ol>
  );
}
