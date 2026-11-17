import { CanvasTexture, SRGBColorSpace } from "three";
import { skills } from "@/lib/content";

export const ATLAS_COLS = 4;
export const ATLAS_ROWS = Math.ceil(skills.length / ATLAS_COLS);
/** Cell aspect matches the label quad on the badge face (4:1). */
const CELL_W = 512;
const CELL_H = 128;
/** Layout below is authored at 640px per cell and scaled to the cell size. */
const S = CELL_W / 640;

/** Badge face color. The atlas background matches it so labels sit flush. */
export const BADGE_FACE = "#141417";

let atlas: Promise<CanvasTexture> | null = null;

/**
 * All skill labels in one texture, so every badge renders from a single
 * instanced draw call. Drawn with the page's own Geist faces (from
 * next/font), so it waits for them to load. Cached for use() + Suspense.
 */
export function loadBadgeAtlas() {
  atlas ??= drawAtlas();
  return atlas;
}

async function drawAtlas() {
  const styles = getComputedStyle(document.documentElement);
  const sans = styles.getPropertyValue("--font-geist-sans").trim() || "system-ui, sans-serif";
  const mono = styles.getPropertyValue("--font-geist-mono").trim() || "ui-monospace, monospace";
  await Promise.all([document.fonts.load(`600 ${60 * S}px ${sans}`), document.fonts.load(`500 ${22 * S}px ${mono}`)]);

  const canvas = document.createElement("canvas");
  canvas.width = CELL_W * ATLAS_COLS;
  canvas.height = CELL_H * ATLAS_ROWS;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");

  ctx.fillStyle = BADGE_FACE;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = "middle";

  skills.forEach((skill, i) => {
    const x = (i % ATLAS_COLS) * CELL_W;
    const cy = Math.floor(i / ATLAS_COLS) * CELL_H + CELL_H / 2;

    ctx.fillStyle = skill.color;
    ctx.beginPath();
    ctx.arc(x + 52 * S, cy, 11 * S, 0, Math.PI * 2);
    ctx.fill();

    const group = skill.group.toUpperCase();
    ctx.font = `500 ${22 * S}px ${mono}`;
    ctx.fillStyle = "#71717a";
    ctx.textAlign = "right";
    ctx.fillText(group, x + CELL_W - 40 * S, cy + S);
    const groupWidth = ctx.measureText(group).width;

    // Shrink long names until they clear the group label.
    const maxWidth = CELL_W - (92 + 64) * S - groupWidth;
    let size = 60 * S;
    ctx.font = `600 ${size}px ${sans}`;
    while (ctx.measureText(skill.name).width > maxWidth && size > 30 * S) {
      size -= 2 * S;
      ctx.font = `600 ${size}px ${sans}`;
    }
    ctx.fillStyle = "#f4f4f5";
    ctx.textAlign = "left";
    ctx.fillText(skill.name, x + 86 * S, cy + 3 * S);
  });

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
