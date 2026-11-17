"use client";

import { useRef, type MouseEvent } from "react";
import { motion } from "framer-motion";
import { useLenis } from "lenis/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Button } from "./Button";
import { SoundToggle } from "./SoundToggle";
import { playSound } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { sections, site, type SectionId } from "@/lib/content";
import { useStore } from "@/store/useStore";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function Navbar() {
  const section = useStore((s) => s.section);
  const closeProject = useStore((s) => s.closeProject);
  const lenis = useLenis();
  const progress = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    gsap.fromTo(
      progress.current,
      { scaleX: 0 },
      { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: true } },
    );
  });

  // Lenis' `anchors` option smooth-scrolls hash links, but it is stopped while
  // a project is focused, so close the project first and scroll ourselves.
  const navigate = (event: MouseEvent<HTMLAnchorElement>, id: SectionId) => {
    playSound("click");
    if (useStore.getState().activeProject === null) return;
    event.preventDefault();
    closeProject();
    requestAnimationFrame(() => lenis?.scrollTo(`#${id}`));
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40">
      <div ref={progress} className="h-px origin-left scale-x-0 bg-accent/80" />
      <nav
        aria-label="Primary"
        className="mx-auto flex max-w-[1600px] items-center justify-between px-4 pt-4 md:px-8"
      >
        <a
          href="#hero"
          onClick={(e) => navigate(e, "hero")}
          className="pointer-events-auto flex items-center gap-3"
          aria-label={`${site.name}, back to top`}
        >
          <span className="grid size-9 place-items-center rounded-full border border-zinc-800 bg-zinc-950/60 font-mono text-xs text-zinc-200 backdrop-blur-md">
            {site.name[0]}
          </span>
          <span className="hidden text-sm font-medium tracking-tight text-zinc-200 sm:block">{site.name}</span>
        </a>

        <ul className="pointer-events-auto hidden items-center gap-1 rounded-full border border-zinc-800/80 bg-zinc-950/50 p-1 backdrop-blur-md md:flex">
          {sections.slice(1).map(({ id, label }) => (
            <li key={id} className="relative">
              {section === id && (
                <motion.span
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-full bg-zinc-800/90"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <a
                href={`#${id}`}
                onClick={(e) => navigate(e, id)}
                aria-current={section === id ? "location" : undefined}
                className={cn(
                  "relative block rounded-full px-4 py-1.5 text-[13px] transition-colors",
                  section === id ? "text-zinc-50" : "text-zinc-400 hover:text-zinc-100",
                )}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <SoundToggle />
          <Button href="#contact" size="sm" className="hidden sm:inline-flex">
            Let&apos;s talk
          </Button>
        </div>
      </nav>
    </header>
  );
}
