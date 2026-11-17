import { education, experience, type Role, type Study } from "@/lib/content";
import { TIMELINE, monthToYear } from "@/lib/world";

/**
 * Career timeline geometry. This module loads with the canvas chunk, which
 * never runs on the server, so it may read today's date: the current role and
 * the "now" marker grow with time.
 */
const today = new Date();
export const NOW = today.getFullYear() + (today.getMonth() + (today.getDate() - 1) / 31) / 12;

/** Undated education stays in the text chapter without inventing a timeline span. */
export const datedEducation = education.filter(
  (study): study is Study & { start: number; end: number } => study.start !== undefined && study.end !== undefined,
);
export const FIRST_YEAR = Math.min(
  ...experience.map((role) => Math.floor(monthToYear(role.start))),
  ...datedEducation.map((study) => study.start),
  Math.floor(NOW),
);

/** Centered so the camera's travel stays balanced around x = 0. */
const CENTER = (FIRST_YEAR + NOW) / 2;
export const yearToX = (year: number) => (year - CENTER) * TIMELINE.unit;

export type Span = { start: number; end: number };

/** Roles cover whole months: from the first of the start month to the end of the last. */
export const roleSpan = (role: Role): Span => ({
  start: monthToYear(role.start),
  end: role.end ? monthToYear(role.end) + 1 / 12 : NOW,
});

const studyStart = datedEducation.length ? Math.min(...datedEducation.map((study) => study.start)) : FIRST_YEAR;
const studyEnd = datedEducation.length ? Math.max(...datedEducation.map((study) => study.end)) : NOW;

/** The rail runs a little before the first year and trails off into a dashed future. */
export const RAIL = { start: yearToX(FIRST_YEAR) - 0.5, now: yearToX(NOW), end: yearToX(NOW) + 2.6 };

/** Camera focus for each Experience chapter: every role, then education (framed wider). */
export const CHAPTER_FOCUS = [
  ...experience.map((role) => {
    const { start, end } = roleSpan(role);
    return { x: yearToX((start + end) / 2), wide: false };
  }),
  { x: yearToX((studyStart + studyEnd) / 2), wide: true },
];

/** How far the drawing head has passed `x`, as 0..1 over a short fade. */
export const revealAt = (head: number, x: number, fade = 1.2) => Math.min(Math.max((head - x) / fade, 0), 1);
