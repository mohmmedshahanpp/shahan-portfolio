const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Two-digit index label: 1 → "01". */
export const pad = (n: number) => String(n).padStart(2, "0");

/** "2023-08" → "Aug 2023". Pure string work, so it is safe during prerendering. */
export function formatMonth(date: string) {
  const [year, month] = date.split("-");
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

/** "Mar 2026 — Present". */
export const formatSpan = (start: string, end?: string) =>
  `${formatMonth(start)} — ${end ? formatMonth(end) : "Present"}`;
