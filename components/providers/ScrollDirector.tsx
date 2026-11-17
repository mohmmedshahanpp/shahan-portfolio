"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { sections } from "@/lib/content";
import { transient, useStore } from "@/store/useStore";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Maps page scroll to scene state with ScrollTrigger:
 * - one scrubbed tween per section transition drives the camera (CameraRig
 *   blends poses by these values),
 * - section toggles feed the navbar and scene,
 * - overall progress feeds anything that wants it.
 */
export function ScrollDirector() {
  const setSection = useStore((s) => s.setSection);

  useGSAP(() => {
    sections.slice(1).forEach(({ id }, i) => {
      gsap.fromTo(
        transient.stages[i],
        { p: 0 },
        {
          p: 1,
          ease: "none",
          // The camera arrives as the section's top reaches 25% of the viewport,
          // then holds while the section is read.
          scrollTrigger: { trigger: `#${id}`, start: "top bottom", end: "top 25%", scrub: true },
        },
      );
    });

    sections.forEach(({ id }) => {
      ScrollTrigger.create({
        trigger: `#${id}`,
        start: "top 55%",
        end: "bottom 55%",
        onToggle: (self) => {
          if (self.isActive) setSection(id);
        },
      });
    });

    ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        transient.scroll.progress = self.progress;
      },
    });
  }, []);

  return null;
}
