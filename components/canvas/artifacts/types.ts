import type { RefObject } from "react";
import type { Color } from "three";

/** Spin, click "pulse" and visibility shared between an exhibit and its artifact. */
export type Motion = { spinX: number; spinY: number; pulse: number; visible: boolean };

/**
 * Every sculpture gets the project color (linear), a bloom-ready `glow`
 * version of it, and the exhibit's motion state. Artifacts skip their
 * per-frame work while `motion.current.visible` is false.
 */
export type ArtifactProps = { color: Color; glow: Color; motion: RefObject<Motion> };
