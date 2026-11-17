"use client";

import { useEffect, useRef } from "react";
import { useLenis } from "lenis/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowIcon } from "./icons";
import { playSound } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { projects } from "@/lib/content";
import { pad } from "@/lib/format";
import { GALLERY_TRIGGER, projectScrollY } from "@/lib/gallery";
import { galleryPosition } from "@/lib/world";
import { transient, useStore } from "@/store/useStore";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * The gallery's card track. While the Work section is pinned, page scroll
 * slides the track sideways and the camera walks the pedestal row by the same
 * position (CameraRig), so the centered card always sits under its sculpture.
 * Hover lights a pedestal; click flies the camera into that showcase.
 */
export function ProjectList() {
  const hovered = useStore((s) => s.hoveredProject);
  const centered = useStore((s) => s.galleryIndex);
  const hoverProject = useStore((s) => s.hoverProject);
  const openProject = useStore((s) => s.openProject);
  const setGalleryIndex = useStore((s) => s.setGalleryIndex);
  const lenis = useLenis();
  const track = useRef<HTMLOListElement>(null);

  useGSAP(() => {
    const list = track.current;
    if (!list) return;
    const setX = gsap.quickSetter(list, "x", "px");
    let offset = 0;
    let stride = 0;

    const measure = () => {
      const [first, second] = Array.from(list.children) as HTMLElement[];
      stride = second ? second.offsetLeft - first.offsetLeft : 0;
      // Center card 0 in the full-bleed viewport the track lives in.
      offset = (list.parentElement?.clientWidth ?? window.innerWidth) / 2 - first.offsetLeft - first.offsetWidth / 2;
    };
    const layout = (progress: number) => {
      const position = galleryPosition(progress, projects.length);
      transient.gallery.position = position;
      setX(offset - position * stride);
      const index = Math.round(position);
      if (index !== useStore.getState().galleryIndex) setGalleryIndex(index);
    };

    const trigger = ScrollTrigger.create({
      id: GALLERY_TRIGGER,
      trigger: "#work",
      start: "top top",
      end: "bottom bottom",
      onRefresh: (self) => {
        measure();
        layout(self.progress);
      },
      onUpdate: (self) => layout(self.progress),
    });
    measure();
    layout(trigger.progress);
  }, []);

  // Leaving a showcase: re-center the gallery on the project last viewed, so
  // stepping through projects in the panel carries over to the page.
  useEffect(
    () =>
      useStore.subscribe(
        (s) => s.activeProject,
        (active, previous) => {
          if (active !== null || previous === null || useStore.getState().section !== "work") return;
          const y = projectScrollY(previous);
          // Lenis is still stopped for focus mode at this point, hence `force`.
          if (y !== null) lenis?.scrollTo(y, { immediate: true, force: true });
        },
      ),
    [lenis],
  );

  const scrollToProject = (index: number) => {
    const y = projectScrollY(index);
    if (y !== null) lenis?.scrollTo(y, { duration: 0.9 });
  };

  return (
    <div className="pointer-events-auto">
      <div className="mb-4 flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
        <span className="flex min-w-0 items-center gap-3">
          <span aria-hidden className="relative h-px w-14 shrink-0 overflow-hidden bg-zinc-800 md:w-20">
            <span
              className="absolute inset-y-0 left-0 bg-accent transition-[width] duration-500"
              style={{ width: `${((centered + 1) / projects.length) * 100}%` }}
            />
          </span>
          <span className="truncate">{projects[centered].category}</span>
        </span>
        <span className="shrink-0">
          <span className="text-zinc-200">{pad(centered + 1)}</span> / {pad(projects.length)}
        </span>
      </div>

      {/* Full-bleed and clipped: the track slides past both screen edges. */}
      <div data-gallery className="-mx-5 overflow-x-clip md:-mx-10">
        <ol ref={track} className="relative flex w-max gap-3 md:gap-4">
          {projects.map((project, i) => {
            const lit = hovered === i || (hovered === null && centered === i);
            return (
              <li key={project.id} className="w-[min(78vw,22rem)] shrink-0 md:w-[23rem]">
                <button
                  type="button"
                  data-index={i}
                  data-cursor="view"
                  onPointerEnter={(e) => e.pointerType === "mouse" && hoverProject(i)}
                  onPointerLeave={(e) => e.pointerType === "mouse" && hoverProject(null)}
                  onFocus={(e) => {
                    hoverProject(i);
                    // Keyboard focus may land on a card that is off-screen in the track.
                    if (e.currentTarget.matches(":focus-visible")) scrollToProject(i);
                  }}
                  onClick={() => {
                    openProject(i);
                    playSound("whoosh");
                  }}
                  aria-label={`Open ${project.title}: ${project.tagline}`}
                  className={cn(
                    "group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-zinc-950/55 p-5 text-left backdrop-blur-md transition-[border-color,opacity] duration-500",
                    lit ? "border-zinc-600 opacity-100" : "border-zinc-800/80 opacity-55 hover:opacity-100",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute inset-x-0 bottom-0 h-24 transition-opacity duration-500 group-hover:opacity-100",
                      lit ? "opacity-60" : "opacity-0",
                    )}
                    style={{ background: `radial-gradient(60% 100% at 50% 100%, ${project.color}26, transparent)` }}
                  />
                  <span className="flex items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                    <span className="flex items-center gap-2">
                      <span className="size-1.5 rounded-full" style={{ background: project.color }} />
                      {pad(i + 1)}
                    </span>
                    <span className="truncate">{project.org ?? project.category}</span>
                  </span>
                  <span className="mt-7 text-2xl font-medium leading-tight tracking-[-0.03em] text-zinc-50">
                    {project.title}
                  </span>
                  <span className="mt-1.5 text-sm leading-snug text-zinc-400">{project.tagline}</span>
                  <span className="mt-auto flex items-end justify-between gap-3 pt-6">
                    <span className="flex flex-wrap gap-1.5">
                      {(project.stack.length ? project.stack.slice(0, 3) : [project.category]).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-full border border-zinc-800 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400"
                        >
                          {tech}
                        </span>
                      ))}
                    </span>
                    <span className="grid size-8 shrink-0 place-items-center rounded-full border border-zinc-800 text-zinc-300 transition-all duration-300 group-hover:border-zinc-500 group-hover:text-white">
                      <ArrowIcon className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
