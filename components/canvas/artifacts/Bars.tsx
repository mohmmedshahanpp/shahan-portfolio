"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Matrix4, Quaternion, Sphere, Vector3, type InstancedMesh } from "three";
import type { ArtifactProps } from "./types";

const BAR_COUNT = 28;
const barMatrix = new Matrix4();
const barPosition = new Vector3();
const barRotation = new Quaternion();
const barScale = new Vector3();
const UP = new Vector3(0, 1, 0);

/** Workstager: a ring of live analytics bars, like its D3.js dashboards. */
export function BarsArtifact({ color, glow, motion }: ArtifactProps) {
  const bars = useRef<InstancedMesh>(null);
  useEffect(() => {
    // Bars animate in place, so a fixed bounding sphere keeps culling correct.
    if (bars.current) bars.current.boundingSphere = new Sphere(new Vector3(), 1.2);
  }, []);
  useFrame(({ clock }) => {
    const mesh = bars.current;
    if (!mesh || !motion.current.visible) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < BAR_COUNT; i++) {
      const angle = (i / BAR_COUNT) * Math.PI * 2;
      const height = 0.2 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 0.45)) + motion.current.pulse * 0.4;
      barPosition.set(Math.cos(angle) * 0.62, height / 2 - 0.45, Math.sin(angle) * 0.62);
      barRotation.setFromAxisAngle(UP, -angle);
      mesh.setMatrixAt(i, barMatrix.compose(barPosition, barRotation, barScale.set(1, height, 1)));
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={bars} args={[undefined, undefined, BAR_COUNT]}>
        <boxGeometry args={[0.07, 1, 0.07]} />
        <meshStandardMaterial color="#1c1c20" metalness={0.5} roughness={0.3} emissive={color} emissiveIntensity={0.7} />
      </instancedMesh>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.46}>
        <ringGeometry args={[0.5, 0.74, 64]} />
        <meshBasicMaterial color={glow} transparent opacity={0.3} toneMapped={false} />
      </mesh>
    </group>
  );
}
