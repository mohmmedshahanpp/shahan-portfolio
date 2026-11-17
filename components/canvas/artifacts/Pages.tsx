"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CanvasTexture,
  Color,
  DoubleSide,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Group,
  type Mesh,
} from "three";
import type { ArtifactProps } from "./types";
import { clamp, easeInOutCubic } from "@/lib/world";

const PAGE_COUNT = 7;
const PAGE = { w: 0.6, h: 0.8 };

/** A promotional catalog page: offer banner, product tiles, price tags. */
function drawCatalogPage(accent: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#f4f4f5";
    ctx.fillRect(0, 0, 240, 320);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 240, 62);
    ctx.fillStyle = "#09090b";
    ctx.font = "700 26px system-ui, sans-serif";
    ctx.fillText("OFFERS", 18, 42);
    ctx.beginPath();
    ctx.arc(200, 31, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.font = "700 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("%", 200, 38);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const x = 16 + col * 112;
        const y = 80 + row * 116;
        ctx.fillStyle = "#e4e4e7";
        ctx.fillRect(x, y, 96, 70);
        ctx.fillStyle = "#d4d4d8";
        ctx.beginPath();
        ctx.arc(x + 48, y + 35, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.fillRect(x, y + 78, 38, 14);
        ctx.fillStyle = "#a1a1aa";
        ctx.fillRect(x + 44, y + 80, 52, 5);
        ctx.fillRect(x + 44, y + 88, 36, 5);
      }
    }
    ctx.fillStyle = "#d4d4d8";
    ctx.fillRect(16, 302, 208, 4);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Nesto Group: a generated catalog fanning open and shut, with an offer tag floating above. */
export function PagesArtifact({ color, glow, motion }: ArtifactProps) {
  const pages = useRef<(Mesh | null)[]>([]);
  const tag = useRef<Group>(null);
  const texture = useMemo(() => drawCatalogPage(`#${color.getHexString()}`), [color]);
  const geometry = useMemo(() => new PlaneGeometry(PAGE.w, PAGE.h).translate(PAGE.w / 2, 0, 0), []);
  // One material shared by every page; emissive keeps the paper readable in the dark.
  const paper = useMemo(
    () =>
      new MeshStandardMaterial({
        map: texture,
        emissiveMap: texture,
        emissive: new Color("#ffffff"),
        emissiveIntensity: 0.3,
        roughness: 0.75,
        side: DoubleSide,
      }),
    [texture],
  );
  useEffect(
    () => () => {
      texture.dispose();
      paper.dispose();
    },
    [texture, paper],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ clock }) => {
    if (!motion.current.visible) return;
    const t = clock.elapsedTime * (1 + motion.current.pulse * 2);
    const open = 0.5 - 0.5 * Math.cos(t * 0.75);
    pages.current.forEach((page, i) => {
      if (!page) return;
      // Pages follow each other open, like a thumb riffling the edge.
      const fan = easeInOutCubic(clamp(open * 1.3 - (i / PAGE_COUNT) * 0.3, 0, 1));
      page.rotation.y = -((i + 0.5) / PAGE_COUNT) * Math.PI * 0.92 * fan - i * 0.015;
    });
    if (tag.current) {
      tag.current.position.y = 0.66 + Math.sin(t * 1.6) * 0.04;
      tag.current.rotation.set(0, Math.sin(t * 0.9) * 0.6, Math.sin(t * 2.2) * 0.18);
    }
  });

  return (
    <group position-x={-0.12}>
      <mesh>
        <cylinderGeometry args={[0.018, 0.018, PAGE.h + 0.06, 12]} />
        <meshStandardMaterial color="#3f3f46" metalness={1} roughness={0.3} />
      </mesh>
      {Array.from({ length: PAGE_COUNT }, (_, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            pages.current[i] = mesh;
          }}
          geometry={geometry}
          material={paper}
        />
      ))}
      <group ref={tag} position-y={0.66}>
        <mesh>
          <boxGeometry args={[0.24, 0.12, 0.016]} />
          <meshBasicMaterial color={glow} toneMapped={false} />
        </mesh>
        <mesh position-x={-0.08}>
          <torusGeometry args={[0.018, 0.006, 8, 24]} />
          <meshBasicMaterial color="#09090b" />
        </mesh>
      </group>
    </group>
  );
}
