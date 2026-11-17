"use client";

import type { ArtifactProps } from "./types";

/** Developer Portfolio: an iridescent knot, a little showpiece of craft. */
export function KnotArtifact({ glow }: Pick<ArtifactProps, "glow">) {
  return (
    <group scale={0.95}>
      <mesh>
        <torusKnotGeometry args={[0.5, 0.15, 256, 32, 2, 3]} />
        <meshPhysicalMaterial color="#111114" metalness={1} roughness={0.16} clearcoat={1} iridescence={0.8} />
      </mesh>
      <mesh scale={1.04}>
        <torusKnotGeometry args={[0.5, 0.15, 128, 12, 2, 3]} />
        <meshBasicMaterial color={glow} wireframe transparent opacity={0.12} toneMapped={false} />
      </mesh>
    </group>
  );
}
