import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects } from "./content";

/** Id of the ScrollTrigger that pins the Work section (created in ProjectList). */
export const GALLERY_TRIGGER = "gallery";

/**
 * Page scroll offset that centers project `index` in the gallery, or null
 * before the gallery trigger exists. Client only.
 */
export function projectScrollY(index: number) {
  const trigger = ScrollTrigger.getById(GALLERY_TRIGGER);
  if (!trigger) return null;
  const last = projects.length - 1;
  return trigger.start + (trigger.end - trigger.start) * (last > 0 ? index / last : 0);
}
