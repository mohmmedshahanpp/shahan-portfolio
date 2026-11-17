"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { PALETTE } from "@/lib/world";

/**
 * Studio lighting built from Lightformers and rendered once into an
 * environment map. No HDR download, and the glass and metal get crisp,
 * art-directed reflections, including warm accent strips.
 */
export function Lighting() {
  return (
    <>
      <ambientLight intensity={0.2} />
      <directionalLight position={[4, 8, 6]} intensity={1.4} />
      <directionalLight position={[-6, -2, -4]} intensity={0.5} color={PALETTE.accent} />
      <Environment resolution={256} frames={1} environmentIntensity={0.9}>
        <group rotation={[-Math.PI / 4, -0.3, 0]}>
          <Lightformer form="rect" intensity={3} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={[10, 10, 1]} />
          <Lightformer form="rect" intensity={2} rotation-y={Math.PI / 2} position={[-5, 1, -1]} scale={[20, 0.6, 1]} />
          <Lightformer form="rect" intensity={2} rotation-y={Math.PI / 2} position={[-5, -1, -1]} scale={[20, 0.4, 1]} />
          <Lightformer form="rect" intensity={1.5} rotation-y={-Math.PI / 2} position={[10, 1, 0]} scale={[20, 1.5, 1]} />
          <Lightformer
            form="rect"
            color={PALETTE.accent}
            intensity={6}
            rotation-y={-Math.PI / 2}
            position={[8, -2, 3]}
            scale={[12, 0.3, 1]}
          />
          <Lightformer form="ring" color={PALETTE.accent} intensity={2} position={[-2, 3, 8]} scale={3} />
        </group>
      </Environment>
    </>
  );
}
