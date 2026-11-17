/**
 * World layout: where each 3D station lives and how the camera frames it.
 *
 * The page is one continuous world. Each DOM section has a station stacked
 * downward along -Y, and the camera travels between them as you scroll.
 * Everything here is plain numbers (no three.js import) so it can be shared
 * by the scene, the camera rig and DOM code alike.
 */

export type Vec3 = [x: number, y: number, z: number];
export type Pose = { position: Vec3; target: Vec3 };

export const CAMERA_FOV = 35;
export const TAN_HALF_FOV = Math.tan((CAMERA_FOV * Math.PI) / 360);

export const PALETTE = {
  ink: "#09090b",
  accent: "#ff5a1f",
  amber: "#ffb020",
  zinc100: "#f4f4f5",
  zinc300: "#d4d4d8",
  zinc400: "#a1a1aa",
  zinc500: "#71717a",
  zinc600: "#52525b",
  zinc700: "#3f3f46",
  zinc800: "#27272a",
  zinc900: "#18181b",
} as const;

/** Y position of each station. */
export const STATION = {
  monolith: 0,
  experience: -14,
  stack: -30,
  work: -46,
  contact: -62,
} as const;

/** Phones and narrow windows get stacked, centered compositions. */
export const isPortrait = (aspect: number) => aspect < 0.85;

// ── Helpers ───────────────────────────────────────────────────────────────

export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Camera distance that fits `halfWidth` world units horizontally. */
const distanceForHalfWidth = (halfWidth: number, aspect: number) =>
  halfWidth / (TAN_HALF_FOV * aspect);

// ── Physics tray (Stack section) ──────────────────────────────────────────

export const TRAY = {
  floorY: STATION.stack - 2.4,
  // High enough to stack every badge's spawn point below it.
  ceilingY: STATION.stack + 22,
} as const;

/** Phones get a deeper tray: the narrow width alone would pile the badges over the copy. */
export const trayHalfDepth = (aspect: number) => (isPortrait(aspect) ? 2.4 : 1.4);

/** Badge body dimensions: width, height, depth, corner radius. */
export const BADGE = { w: 2, h: 0.7, d: 0.26, r: 0.085 } as const;

const stackCameraDistance = (aspect: number) =>
  isPortrait(aspect) ? 18.5 : Math.max(12.5, distanceForHalfWidth(6.8, aspect));

/** Half-width of the tray walls, sized so the badges never leave the frame. */
export function trayHalfWidth(aspect: number) {
  const visible = stackCameraDistance(aspect) * TAN_HALF_FOV * aspect;
  return clamp(visible - (isPortrait(aspect) ? 0.35 : 1.1), 2.1, 6);
}

// ── Career timeline (Experience section) ─────────────────────────────────

export const TIMELINE = {
  /** World units per year. */
  unit: 1.3,
  /** Lane heights above and below the rail: roles on top, studies beneath. */
  workY: 0.62,
  studyY: -0.6,
} as const;

/** "2023-08" → 2023.583 (the start of that month). */
export function monthToYear(date: string) {
  const [year, month] = date.split("-").map(Number);
  return year + (month - 1) / 12;
}

/** Camera framing one stretch of the timeline, centered on `focusX`. */
export function timelinePose(aspect: number, focusX: number, wide: boolean): Pose {
  const y = STATION.experience;
  if (isPortrait(aspect)) {
    // Phones keep the rail in the top third, just under the navbar, while the
    // chapters scroll below.
    const distance = wide ? 16.5 : 14.5;
    return { position: [focusX, y - 0.6, distance], target: [focusX, y - 1.65, 0] };
  }
  // Seen from the right at an angle: the past recedes into the fog behind the
  // copy column while the chapter in focus sits close, ~68% across the screen.
  const distance = wide ? 10.5 : 8.2;
  const yaw = 0.5;
  const right: Vec3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const shift = 0.36 * distance * TAN_HALF_FOV * aspect;
  const x = focusX - right[0] * shift;
  const z = -right[2] * shift;
  return {
    position: [x + Math.sin(yaw) * distance, y + 1.1, z + Math.cos(yaw) * distance],
    target: [x, y + 0.15, z],
  };
}

// ── Project gallery (Work section) ────────────────────────────────────────

export const GALLERY = {
  /** Distance between neighbouring pedestals. */
  spacing: 3.35,
  /** Page scroll, in svh, spent travelling from one project to the next. */
  step: 36,
} as const;

/** X of a (possibly fractional) gallery position; the row is centered on x = 0. */
export const galleryX = (position: number, count: number) => (position - (count - 1) / 2) * GALLERY.spacing;

/** Pedestal base position for each project: one straight row the camera walks along. */
export function showcasePositions(count: number): Vec3[] {
  return Array.from({ length: count }, (_, i) => [galleryX(i, count), STATION.work, 0]);
}

/**
 * Pinned-scroll progress (0..1) → gallery position (0..count-1). Each project
 * holds for a beat before the walk to the next one, like a soft snap that never
 * fights the scroll.
 */
export function galleryPosition(progress: number, count: number) {
  const last = count - 1;
  if (last <= 0) return 0;
  const raw = clamp(progress, 0, 1) * last;
  const index = Math.min(Math.floor(raw), last - 1);
  return index + smoothstep(0.15, 0.85, raw - index);
}

/** Height of the floating artifact above its pedestal base. */
export const ARTIFACT_LIFT = 1.95;

/** Gallery framing around x = 0; the camera rig shifts it to the current position. */
export function showcaseOverviewPose(aspect: number): Pose {
  if (isPortrait(aspect)) {
    // Phones frame one exhibit at a time, between the header and the cards.
    return {
      position: [0, STATION.work + 2.1, 9.5],
      target: [0, STATION.work + 1.55, 0],
    };
  }
  // Far enough that the exhibits fit between the header and the card row.
  const distance = Math.max(13.5, distanceForHalfWidth(6.6, aspect));
  return {
    position: [0, STATION.work + 2.3, distance],
    target: [0, STATION.work + 1.35, 0],
  };
}

/** Close-up framing used when a project card is opened. */
export function showcaseFocusPose(aspect: number, base: Vec3): Pose {
  const artifact = add(base, [0, ARTIFACT_LIFT, 0]);
  if (isPortrait(aspect)) {
    // The detail panel is a bottom sheet, so push the artifact up.
    return {
      position: add(artifact, [0, 0.35, 9]),
      target: add(artifact, [0, -1.25, 0]),
    };
  }
  // The detail panel docks left, so frame the artifact right of center.
  return {
    position: add(artifact, [0.95, 0.7, 6.4]),
    target: add(artifact, [-1.55, -0.15, 0]),
  };
}

// ── Contact portal ────────────────────────────────────────────────────────

export function portalTransform(aspect: number): { position: Vec3; scale: number } {
  if (isPortrait(aspect)) {
    return { position: [0, STATION.contact + 1.7, -1.5], scale: 0.72 };
  }
  // Keep the portal right of center at any landscape aspect ratio.
  const x = clamp(0.42 * 11 * TAN_HALF_FOV * aspect, 1.9, 3.2);
  return { position: [x, STATION.contact + 0.15, -1.2], scale: 0.9 };
}

// ── Scroll choreography ───────────────────────────────────────────────────

/**
 * One pose per section, in page order. The camera blends between consecutive
 * poses as each section scrolls into view (see ScrollDirector + CameraRig).
 * The Experience and Work poses are bases: the rig swaps in the active
 * chapter's framing and slides along the gallery.
 */
export function sectionPoses(aspect: number): Pose[] {
  const portrait = isPortrait(aspect);
  const stackDistance = stackCameraDistance(aspect);

  // Shift the hero camera so the monolith sits ~73% across any landscape screen.
  const heroShift = 0.46 * 8.6 * TAN_HALF_FOV * aspect;
  // Phones keep the monolith in the top third, clear of the copy below.
  const hero: Pose = portrait
    ? { position: [0, -2.4, 19.5], target: [0, -3.4, 0] }
    : { position: [-heroShift, 0.35, 8.6], target: [-heroShift, -0.1, 0] };

  const about: Pose = portrait
    ? { position: [4.6, -0.9, 19], target: [0.35, -3.25, 0] }
    : { position: [4.3, 1.05, 8.3], target: [-1.5, -0.15, 0.7] };

  const experience = timelinePose(aspect, 0, false);

  // Phones frame the tray lower on screen, below the copy and the controls.
  const stack: Pose = {
    position: [0, STATION.stack + (portrait ? 3.6 : 1.7), stackDistance],
    target: [0, STATION.stack + (portrait ? 0.4 : -1.0), 0],
  };

  const work = showcaseOverviewPose(aspect);

  const contact: Pose = portrait
    ? { position: [0, STATION.contact + 0.2, 14], target: [0, STATION.contact - 1.3, 0] }
    : { position: [0.2, STATION.contact + 0.6, 9.8], target: [0.2, STATION.contact + 0.1, 0] };

  return [hero, about, experience, stack, work, contact];
}

/**
 * Sideways "swing" applied mid-transition (weighted by sin(πt)) so the camera
 * arcs between stations instead of sliding in a straight line.
 */
export const TRANSITION_ARCS: Vec3[] = [
  [1.4, 0.5, 1.6],
  [0, 0.2, 4],
  [-1, 0.3, 4],
  [1.2, 0.4, 4.5],
  [-1.6, 0.6, 3.5],
];
