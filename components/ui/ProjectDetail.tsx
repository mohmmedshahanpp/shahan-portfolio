"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRightIcon, ChevronIcon, CloseIcon } from "./icons";
import { playSound } from "@/lib/audio";
import { projects } from "@/lib/content";
import { pad } from "@/lib/format";
import { useStore } from "@/store/useStore";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Focus mode panel. Opening a project flies the camera into its showcase
 * (CameraRig) and locks page scroll (SmoothScroll). Esc closes, arrow keys
 * step between projects, and focus returns to the card that opened it.
 */
export function ProjectDetail() {
  const active = useStore((s) => s.activeProject);
  const closeProject = useStore((s) => s.closeProject);
  const stepProject = useStore((s) => s.stepProject);
  const closeButton = useRef<HTMLButtonElement>(null);
  const lastViewed = useRef<number | null>(null);
  const isOpen = active !== null;

  useEffect(() => {
    if (active !== null) lastViewed.current = active;
  }, [active]);

  useEffect(() => {
    if (!isOpen) return;
    const root = document.documentElement;
    // Fades the page content out so the showcase stands alone (globals.css).
    root.dataset.projectOpen = "";
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButton.current?.focus({ preventScroll: true });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeProject();
      else if (event.key === "ArrowRight") stepProject(1);
      else if (event.key === "ArrowLeft") stepProject(-1);
      else return;
      playSound("tick");
    };
    window.addEventListener("keydown", onKey);
    const viewed = lastViewed;
    return () => {
      window.removeEventListener("keydown", onKey);
      delete root.dataset.projectOpen;
      // Opened from the gallery: land on the card of the project last viewed,
      // which closing re-centers (see ProjectList), rather than the original card.
      const card =
        opener?.dataset.index === undefined
          ? null
          : document.querySelector<HTMLElement>(`[data-index="${viewed.current}"]`);
      (card ?? opener)?.focus({ preventScroll: true });
    };
  }, [isOpen, closeProject, stepProject]);

  const project = active === null ? null : projects[active];

  return (
    <AnimatePresence>
      {project && active !== null && (
        <motion.aside
          key="project-detail"
          role="dialog"
          aria-labelledby="project-title"
          initial={{ opacity: 0, x: -24, filter: "blur(8px)" }}
          animate={{ opacity: 1, x: 0, filter: "blur(0px)", transition: { duration: 0.8, ease: EASE, delay: 0.35 } }}
          exit={{ opacity: 0, x: -24, filter: "blur(8px)", transition: { duration: 0.35 } }}
          className="fixed inset-x-3 bottom-3 z-50 flex max-h-[54svh] flex-col overflow-hidden rounded-3xl border border-zinc-800/80 bg-zinc-950/75 backdrop-blur-xl md:inset-x-auto md:bottom-6 md:left-6 md:top-24 md:max-h-none md:w-[min(440px,38vw)]"
        >
          <header className="flex items-center justify-between border-b border-zinc-800/80 px-5 py-3.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
              Project <span className="text-zinc-200">{pad(active + 1)}</span> / {pad(projects.length)}
            </span>
            <button
              ref={closeButton}
              type="button"
              onClick={() => {
                closeProject();
                playSound("click");
              }}
              aria-label="Close project"
              className="grid size-8 place-items-center rounded-full border border-zinc-800 text-zinc-400 transition-colors hover:border-zinc-600 hover:text-white"
            >
              <CloseIcon className="size-3.5" />
            </button>
          </header>

          <div data-lenis-prevent className="flex-1 overflow-y-auto px-5 py-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } }}
                exit={{ opacity: 0, y: -12, transition: { duration: 0.2 } }}
              >
                <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                  <span className="size-1.5 shrink-0 rounded-full" style={{ background: project.color }} />
                  {project.org ? `${project.org} · ${project.category}` : project.category}
                </p>
                <h2 id="project-title" className="mt-4 text-4xl font-medium tracking-[-0.04em] text-zinc-50 md:text-5xl">
                  {project.title}
                </h2>
                <p className="mt-2 text-lg leading-snug tracking-tight text-zinc-300">{project.tagline}</p>
                {project.role && (
                  <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                    Role <span className="text-zinc-300">{project.role}</span>
                  </p>
                )}
                <p className="mt-5 text-sm leading-relaxed text-zinc-400">{project.description}</p>
                {project.highlights.length > 0 && (
                  <ul className="mt-5 space-y-2.5">
                    {project.highlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="relative pl-5 text-sm leading-relaxed text-zinc-400 before:absolute before:left-0 before:top-[0.68em] before:h-px before:w-2.5 before:bg-zinc-600"
                      >
                        {highlight}
                      </li>
                    ))}
                  </ul>
                )}
                {project.stack.length > 0 && (
                  <ul className="mt-6 flex flex-wrap gap-1.5">
                    {project.stack.map((tech) => (
                      <li
                        key={tech}
                        className="rounded-full border border-zinc-800 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-zinc-300"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>
                )}
                {(project.links?.live || project.links?.source) && (
                  <div className="mt-8 flex flex-wrap gap-2">
                    {project.links.live && (
                      <a
                        href={project.links.live}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center gap-2 rounded-full bg-zinc-100 px-4 text-sm font-medium text-zinc-950 transition-colors hover:bg-white"
                      >
                        Visit site <ArrowUpRightIcon className="size-3.5" />
                      </a>
                    )}
                    {project.links.source && (
                      <a
                        href={project.links.source}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center gap-2 rounded-full border border-zinc-800 px-4 text-sm text-zinc-200 transition-colors hover:border-zinc-600"
                      >
                        Source <ArrowUpRightIcon className="size-3.5" />
                      </a>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <footer className="flex items-center justify-between gap-3 border-t border-zinc-800/80 px-5 py-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
              <span className="pointer-coarse:hidden">Drag to rotate · Esc to close</span>
              <span className="hidden pointer-coarse:inline">Swipe the artifact to rotate</span>
            </p>
            <div className="flex gap-1.5">
              {([-1, 1] as const).map((direction) => (
                <button
                  key={direction}
                  type="button"
                  onClick={() => {
                    stepProject(direction);
                    playSound("tick");
                  }}
                  aria-label={direction === 1 ? "Next project" : "Previous project"}
                  className="grid size-8 place-items-center rounded-full border border-zinc-800 text-zinc-400 transition-colors hover:border-zinc-600 hover:text-white"
                >
                  <ChevronIcon className={direction === 1 ? "size-3.5" : "size-3.5 rotate-180"} />
                </button>
              ))}
            </div>
          </footer>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
