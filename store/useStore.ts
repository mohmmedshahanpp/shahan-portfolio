import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { projects, sections, type SectionId } from "@/lib/content";

export type Quality = "high" | "low";

export type CursorVariant = "default" | "hover" | "view" | "drag" | "grabbing";

/**
 * Who set a hover highlight. The DOM and the 3D scene both drive the same
 * highlights, and one gesture can hit both (React fires the DOM enter before
 * R3F fires the canvas out), so each side only clears its own.
 */
export type HoverSource = "dom" | "scene";

type PortfolioState = {
  /** Scene assets resolved, shaders compiled: the preloader can leave. */
  ready: boolean;
  /** Render tier. `low` drops postprocessing and thins the particle field. */
  quality: Quality;
  /** Section currently centered in the viewport. */
  section: SectionId;
  /** Project whose 3D showcase the camera is focused on. */
  activeProject: number | null;
  hoveredProject: number | null;
  hoverSource: HoverSource;
  /** Project centered in the scroll-driven gallery. */
  galleryIndex: number;
  /** Experience chapter in view: each role, then education. */
  activeChapter: number;
  /** Set by the 3D timeline to ask the DOM to scroll a chapter into view. */
  chapterRequest: { index: number; id: number } | null;
  /** Monolith layer highlighted in the About section. */
  activePrinciple: number | null;
  principleSource: HoverSource;
  /** Cursor state requested by the 3D scene (DOM hover states are local). */
  cursor: CursorVariant;
  sound: boolean;
  /** Bumped to signal one-shot events to the physics world. */
  scatterSignal: number;
  resetSignal: number;

  setReady: () => void;
  setQuality: (quality: Quality) => void;
  setSection: (section: SectionId) => void;
  openProject: (index: number) => void;
  closeProject: () => void;
  stepProject: (direction: 1 | -1) => void;
  hoverProject: (index: number | null, source?: HoverSource) => void;
  setGalleryIndex: (index: number) => void;
  setChapter: (index: number) => void;
  requestChapter: (index: number) => void;
  setPrinciple: (index: number | null, source?: HoverSource) => void;
  setCursor: (cursor: CursorVariant) => void;
  setSound: (sound: boolean) => void;
  scatterBadges: () => void;
  resetBadges: () => void;
};

/**
 * Discrete, low-frequency state shared by the DOM and the 3D scene.
 * Components subscribe with selectors; the scene reads it inside `useFrame`
 * through `useStore.getState()` so it never re-renders per frame.
 */
export const useStore = create<PortfolioState>()(
  subscribeWithSelector((set) => ({
    ready: false,
    quality: "high",
    section: "hero",
    activeProject: null,
    hoveredProject: null,
    hoverSource: "dom",
    galleryIndex: 0,
    activeChapter: 0,
    chapterRequest: null,
    activePrinciple: null,
    principleSource: "dom",
    cursor: "default",
    sound: false,
    scatterSignal: 0,
    resetSignal: 0,

    setReady: () => set({ ready: true }),
    setQuality: (quality) => set({ quality }),
    setSection: (section) => set({ section }),
    openProject: (index) => set({ activeProject: index, hoveredProject: index, hoverSource: "dom" }),
    // The gallery's centered project takes the highlight back on the way out.
    closeProject: () => set({ activeProject: null, hoveredProject: null }),
    stepProject: (direction) =>
      set(({ activeProject }) => {
        if (activeProject === null) return {};
        const next = (activeProject + direction + projects.length) % projects.length;
        return { activeProject: next, hoveredProject: next, hoverSource: "dom" };
      }),
    hoverProject: (hoveredProject, hoverSource = "dom") => set({ hoveredProject, hoverSource }),
    setGalleryIndex: (galleryIndex) => set({ galleryIndex }),
    setChapter: (activeChapter) => set({ activeChapter }),
    requestChapter: (index) => set((s) => ({ chapterRequest: { index, id: (s.chapterRequest?.id ?? 0) + 1 } })),
    setPrinciple: (activePrinciple, principleSource = "dom") => set({ activePrinciple, principleSource }),
    setCursor: (cursor) => set({ cursor }),
    setSound: (sound) => set({ sound }),
    scatterBadges: () => set((s) => ({ scatterSignal: s.scatterSignal + 1 })),
    resetBadges: () => set((s) => ({ resetSignal: s.resetSignal + 1 })),
  })),
);

/**
 * High-frequency values written by scroll, pointer and GSAP every frame.
 * Mutated in place and read inside `useFrame`; never put these in React state.
 */
export const transient = {
  /** Pointer in normalized device coordinates (-1..1), tracked window-wide. */
  pointer: { x: 0, y: 0, active: false },
  /**
   * Camera progress (0..1) for each transition between consecutive sections,
   * driven by GSAP ScrollTrigger in ScrollDirector.
   */
  stages: sections.slice(1).map(() => ({ p: 0 })),
  scroll: { progress: 0, velocity: 0 },
  /** Fractional project position in the pinned Work gallery (0..count-1). */
  gallery: { position: 0 },
  /** Blend between the scroll camera and the focused project's close-up. */
  focus: { blend: 0, index: 0 },
  /** Intro camera fly-in, tweened from 1 to 0 once the scene is ready. */
  intro: { t: 1 },
  /** Contact portal energy, bumped by terminal keystrokes, decays per frame. */
  portal: { energy: 0 },
};
