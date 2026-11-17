"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import type { ArtifactProps } from "./types";

/** Stellantis Free2Charge: nested rings around a charged core. */
export function GimbalArtifact({ color, motion }: Omit<ArtifactProps, "glow">) {
  const outer = useRef<Group>(null);
  const middle = useRef<Group>(null);
  const inner = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!motion.current.visible) return;
    const boost = 1 + motion.current.pulse * 6;
    if (outer.current) outer.current.rotation.x += delta * 0.6 * boost;
    if (middle.current) middle.current.rotation.y += delta * 0.9 * boost;
    if (inner.current) inner.current.rotation.z += delta * 1.2 * boost;
  });
  const ring = (radius: number) => (
    <mesh>
      <torusGeometry args={[radius, 0.035, 16, 128]} />
      <meshStandardMaterial color="#18181b" metalness={1} roughness={0.22} />
    </mesh>
  );
  return (
    <group ref={outer}>
      {ring(0.8)}
      <group ref={middle}>
        {ring(0.63)}
        <group ref={inner}>
          {ring(0.46)}
          <mesh>
            <icosahedronGeometry args={[0.12, 3]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
