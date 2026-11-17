"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { Color, Matrix4, type InstancedMesh, type Mesh, type MeshStandardMaterial } from "three";
import type { ArtifactProps } from "./types";
import { PALETTE, smoothstep } from "@/lib/world";

const ROWS = 5;
const ROW_WIDTHS = [0.5, 0.42, 0.55, 0.36, 0.47];
const rowY = (i: number) => 0.17 - i * 0.16;
/** One full day: tasks tick off, attendance fills, then it all resets. */
const CYCLE = 6.5;
const DOTS = 12;
const AVATAR = { x: -0.26, y: 0.41 };
/** Distance of the printed content from the board's mid-plane. */
const FRONT = 0.03;
/** The board spins on its pedestal, so both faces carry the list. */
const FACES = [0, Math.PI];

/** Ajfan Employee Management: tasks ticking off and an attendance ring filling around an avatar. */
export function ChecklistArtifact({ glow, motion }: ArtifactProps) {
  const checks = useRef<(Mesh | null)[]>([]);
  const bars = useRef<(MeshStandardMaterial | null)[]>([]);
  const dots = useRef<InstancedMesh>(null);
  const litDots = useRef(-1);
  const dim = useMemo(() => new Color(PALETTE.zinc700), []);
  const todo = useMemo(() => new Color(PALETTE.zinc400), []);
  const done = useMemo(() => new Color(PALETTE.zinc700), []);

  useLayoutEffect(() => {
    const mesh = dots.current;
    if (!mesh) return;
    const matrix = new Matrix4();
    const turn = new Matrix4();
    FACES.forEach((rotation, face) => {
      turn.makeRotationY(rotation);
      for (let i = 0; i < DOTS; i++) {
        const angle = Math.PI / 2 - (i / DOTS) * Math.PI * 2;
        matrix.makeTranslation(AVATAR.x + Math.cos(angle) * 0.125, AVATAR.y + Math.sin(angle) * 0.125, FRONT + 0.01);
        mesh.setMatrixAt(face * DOTS + i, matrix.premultiply(turn));
        // Colors must exist before the first render so the shader compiles with them.
        mesh.setColorAt(face * DOTS + i, dim);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [dim]);

  useFrame(({ clock }) => {
    if (!motion.current.visible) return;
    const t = clock.elapsedTime % CYCLE;
    // A click ticks everything off at once.
    const rush = motion.current.pulse > 0.05;
    for (let i = 0; i < ROWS; i++) {
      const at = 0.6 + i * 0.75;
      const tick = rush ? 1 : smoothstep(at, at + 0.25, t) * (1 - smoothstep(CYCLE - 0.7, CYCLE - 0.25, t));
      for (let face = 0; face < FACES.length; face++) {
        checks.current[face * ROWS + i]?.scale.setScalar(Math.max(tick, 0.0001));
        bars.current[face * ROWS + i]?.color.copy(todo).lerp(done, tick);
      }
    }

    const mesh = dots.current;
    const count = Math.min(DOTS, Math.floor((t / (CYCLE - 0.7)) * (DOTS + 1)));
    if (mesh && count !== litDots.current) {
      litDots.current = count;
      for (let i = 0; i < DOTS * FACES.length; i++) mesh.setColorAt(i, i % DOTS < count ? glow : dim);
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group>
      <RoundedBox args={[0.92, 1.24, 0.05]} radius={0.04} smoothness={4}>
        <meshStandardMaterial color="#141417" metalness={0.35} roughness={0.4} />
      </RoundedBox>
      <mesh position={[0, 0.62, 0]}>
        <boxGeometry args={[0.3, 0.08, 0.07]} />
        <meshStandardMaterial color="#3f3f46" metalness={1} roughness={0.3} />
      </mesh>
      <instancedMesh ref={dots} args={[undefined, undefined, DOTS * FACES.length]}>
        <sphereGeometry args={[0.012, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {FACES.map((rotation, face) => (
        <group key={face} rotation-y={rotation}>
          <mesh position={[AVATAR.x, AVATAR.y, FRONT]}>
            <circleGeometry args={[0.085, 32]} />
            <meshStandardMaterial color={PALETTE.zinc300} roughness={0.6} />
          </mesh>
          <mesh position={[0.08, AVATAR.y + 0.035, FRONT]}>
            <boxGeometry args={[0.34, 0.035, 0.01]} />
            <meshStandardMaterial color={PALETTE.zinc300} />
          </mesh>
          <mesh position={[0.03, AVATAR.y - 0.03, FRONT]}>
            <boxGeometry args={[0.24, 0.028, 0.01]} />
            <meshStandardMaterial color={PALETTE.zinc600} />
          </mesh>
          {ROW_WIDTHS.map((width, i) => (
            <group key={i} position-y={rowY(i)}>
              <RoundedBox args={[0.09, 0.09, 0.012]} radius={0.012} smoothness={2} position={[-0.33, 0, FRONT]}>
                <meshStandardMaterial color={PALETTE.zinc800} roughness={0.5} />
              </RoundedBox>
              <mesh
                ref={(mesh) => {
                  checks.current[face * ROWS + i] = mesh;
                }}
                position={[-0.33, 0, FRONT + 0.012]}
                scale={0.0001}
              >
                <boxGeometry args={[0.06, 0.06, 0.012]} />
                <meshBasicMaterial color={glow} toneMapped={false} />
              </mesh>
              <mesh position={[-0.25 + width / 2, 0, FRONT]}>
                <boxGeometry args={[width, 0.03, 0.012]} />
                <meshStandardMaterial
                  ref={(material) => {
                    bars.current[face * ROWS + i] = material;
                  }}
                  color={todo}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
