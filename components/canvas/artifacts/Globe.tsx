"use client";

import { useMemo } from "react";
import type { ArtifactProps } from "./types";
import { PALETTE } from "@/lib/world";

/** Emailstager: a lattice globe, for provisioning accounts across domains. */
export function GlobeArtifact({ glow }: Pick<ArtifactProps, "glow">) {
  // Evenly distributed points on a sphere (Fibonacci lattice).
  const points = useMemo(() => {
    const count = 420;
    const positions = new Float32Array(count * 3);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      positions.set([Math.cos(golden * i) * r * 0.8, y * 0.8, Math.sin(golden * i) * r * 0.8], i * 3);
    }
    return positions;
  }, []);
  return (
    <group>
      <mesh>
        <icosahedronGeometry args={[0.77, 2]} />
        <meshBasicMaterial color={PALETTE.zinc700} wireframe transparent opacity={0.35} />
      </mesh>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[points, 3]} />
        </bufferGeometry>
        <pointsMaterial color={glow} size={0.035} toneMapped={false} />
      </points>
      <mesh rotation={[Math.PI / 2.4, 0, 0.3]}>
        <torusGeometry args={[1.02, 0.006, 8, 160]} />
        <meshBasicMaterial color={glow} toneMapped={false} />
      </mesh>
    </group>
  );
}
