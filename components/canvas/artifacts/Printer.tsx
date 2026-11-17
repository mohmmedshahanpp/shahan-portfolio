"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, DoubleSide, MeshStandardMaterial, SRGBColorSpace, type Mesh, type MeshBasicMaterial } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { ArtifactProps } from "./types";
import { smoothstep } from "@/lib/world";

const CHECKS = 3;
/** Seconds for one check to feed out and float away; a new one starts every CYCLE / CHECKS. */
const CYCLE = 4.2;
const SLOT = { y: -0.27, z: 0.12 };
const CHECK = { w: 0.84, h: 0.36 };

/** A generic check: security wave pattern, payee and amount fields, signature, MICR line. */
function drawCheck(accent: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 180;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const paper = ctx.createLinearGradient(0, 0, 420, 180);
    paper.addColorStop(0, "#eef2ff");
    paper.addColorStop(1, "#ecfdf5");
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 420, 180);
    ctx.strokeStyle = "rgba(99, 102, 241, 0.13)";
    ctx.lineWidth = 1;
    for (let k = 0; k < 9; k++) {
      ctx.beginPath();
      for (let x = 0; x <= 420; x += 6) {
        const y = 90 + Math.sin(x * 0.03 + k * 0.7) * (30 + k * 6);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = "#3f3f46";
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.fillText("No. 0042", 344, 26);
    ctx.fillText("PAY TO THE ORDER OF", 18, 74);
    ctx.fillRect(150, 76, 160, 1.5);
    ctx.fillRect(18, 108, 250, 1.5);
    ctx.fillRect(262, 146, 140, 1.2);
    ctx.strokeStyle = "#3f3f46";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(326, 56, 78, 28);
    ctx.font = "600 14px ui-monospace, monospace";
    ctx.fillText("***.**", 338, 75);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(272, 138);
    ctx.bezierCurveTo(290, 110, 300, 160, 320, 128);
    ctx.bezierCurveTo(336, 110, 350, 150, 392, 126);
    ctx.stroke();
    ctx.fillStyle = "#52525b";
    ctx.font = "500 14px ui-monospace, monospace";
    ctx.fillText("A004200A 1234567890C 0042", 18, 168);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Mazoon: a check printer feeding job after job, print head busy, status light blinking. */
export function PrinterArtifact({ color, glow, motion }: ArtifactProps) {
  const checks = useRef<(Mesh | null)[]>([]);
  const head = useRef<MeshBasicMaterial>(null);
  const led = useRef<MeshBasicMaterial>(null);
  const texture = useMemo(() => drawCheck(`#${color.getHexString()}`), [color]);
  const body = useMemo(() => new RoundedBoxGeometry(1, 0.3, 0.6, 4, 0.06), []);
  // Each check fades on its own, so each gets its own material.
  const papers = useMemo(
    () =>
      Array.from(
        { length: CHECKS },
        () =>
          new MeshStandardMaterial({
            map: texture,
            emissiveMap: texture,
            emissive: "#ffffff",
            emissiveIntensity: 0.3,
            roughness: 0.7,
            transparent: true,
            side: DoubleSide,
          }),
      ),
    [texture],
  );
  useEffect(
    () => () => {
      texture.dispose();
      papers.forEach((paper) => paper.dispose());
    },
    [texture, papers],
  );
  useEffect(() => () => body.dispose(), [body]);

  useFrame(({ clock }) => {
    if (!motion.current.visible) return;
    const t = clock.elapsedTime * (1 + motion.current.pulse * 2);
    checks.current.forEach((check, i) => {
      if (!check) return;
      const phase = (t / CYCLE + i / CHECKS) % 1;
      const feed = smoothstep(0, 0.42, phase);
      const rise = smoothstep(0.42, 1, phase);
      // Starts hidden inside the body, slides up out of the slot, then drifts off.
      check.position.set(0, SLOT.y - CHECK.h / 2 + feed * (CHECK.h + 0.04) + rise * 0.75, SLOT.z + rise * 0.25);
      check.rotation.set(-0.12 * feed - rise * 0.5, rise * 0.4 * (i % 2 ? 1 : -1), 0);
      (check.material as MeshStandardMaterial).opacity = smoothstep(0, 0.05, phase) * (1 - smoothstep(0.7, 1, phase));
    });
    head.current?.color.copy(glow).multiplyScalar(0.5 + 0.5 * Math.abs(Math.sin(t * 9)));
    led.current?.color.copy(glow).multiplyScalar(Math.sin(t * 12) > 0 ? 1.5 : 0.2);
  });

  return (
    <group>
      <mesh geometry={body} position-y={SLOT.y - 0.15}>
        <meshStandardMaterial color="#18181b" metalness={0.75} roughness={0.32} />
      </mesh>
      <mesh position={[0, SLOT.y + 0.004, SLOT.z]}>
        <boxGeometry args={[0.88, 0.012, 0.04]} />
        <meshStandardMaterial color="#050506" roughness={0.9} />
      </mesh>
      <mesh position={[0, SLOT.y + 0.012, SLOT.z + 0.026]}>
        <boxGeometry args={[0.86, 0.006, 0.006]} />
        <meshBasicMaterial ref={head} color={glow} toneMapped={false} />
      </mesh>
      <mesh position={[0.4, SLOT.y + 0.008, 0.26]}>
        <sphereGeometry args={[0.018, 12, 12]} />
        <meshBasicMaterial ref={led} color={glow} toneMapped={false} />
      </mesh>
      {papers.map((paper, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            checks.current[i] = mesh;
          }}
          material={paper}
        >
          <planeGeometry args={[CHECK.w, CHECK.h]} />
        </mesh>
      ))}
    </group>
  );
}
