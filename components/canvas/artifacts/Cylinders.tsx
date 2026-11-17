"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, type MeshBasicMaterial, type Points } from "three";
import type { ArtifactProps } from "./types";

const FLOOR = -0.55;
const RADIUS = 0.15;
/** Three gas cylinders on a triangle, slightly different heights. */
const TANKS = [0.62, 0.5, 0.56].map((height, i) => {
  const angle = Math.PI / 2 + (i * Math.PI * 2) / 3;
  return { x: Math.cos(angle) * 0.3, z: Math.sin(angle) * 0.3, height, top: FLOOR + height + RADIUS * 2 };
});
const FROST = 70;

function frostPositions() {
  let seed = 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Float32Array.from({ length: FROST * 3 }, (_, k) =>
    k % 3 === 1 ? FLOOR + random() * 1.4 : (random() * 2 - 1) * 0.62,
  );
}

/** Cryo: hospital gas cylinders, fill bands lighting in turn, cold vapor rising. */
export function CylindersArtifact({ color, motion }: ArtifactProps) {
  const bands = useRef<(MeshBasicMaterial | null)[]>([]);
  const frost = useRef<Points>(null);
  const positions = useMemo(() => frostPositions(), []);
  const vapor = useMemo(() => color.clone().lerp(new Color("#ffffff"), 0.55).multiplyScalar(1.4), [color]);

  useFrame(({ clock }, delta) => {
    if (!motion.current.visible) return;
    const t = clock.elapsedTime;
    const pulse = motion.current.pulse;
    bands.current.forEach((band, i) => {
      // A fill sequence runs down the line, one cylinder after the next.
      band?.color.copy(color).multiplyScalar(1.2 + 3.5 * Math.max(0, Math.sin(t * 1.8 - i * 2.1)) + pulse * 4);
    });

    const attribute = frost.current?.geometry.getAttribute("position");
    if (!attribute) return;
    for (let i = 0; i < FROST; i++) {
      let y = attribute.getY(i) + delta * (0.1 + (i % 7) * 0.025) * (1 + pulse * 4);
      if (y > 0.85) y = FLOOR + 0.05;
      attribute.setY(i, y);
    }
    attribute.needsUpdate = true;
  });

  return (
    <group>
      <mesh position-y={FLOOR - 0.02}>
        <cylinderGeometry args={[0.62, 0.62, 0.04, 64]} />
        <meshStandardMaterial color="#121215" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position-y={FLOOR} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.62, 0.006, 6, 96]} />
        <meshBasicMaterial color={vapor} toneMapped={false} />
      </mesh>
      {TANKS.map((tank, i) => (
        <group key={i} position={[tank.x, 0, tank.z]}>
          <mesh position-y={FLOOR + RADIUS + tank.height / 2}>
            <capsuleGeometry args={[RADIUS, tank.height, 8, 32]} />
            <meshStandardMaterial color="#1a1a1e" metalness={1} roughness={0.26} />
          </mesh>
          <mesh position-y={FLOOR + RADIUS + tank.height * 0.62} rotation-x={Math.PI / 2}>
            <torusGeometry args={[RADIUS + 0.006, 0.012, 8, 48]} />
            <meshBasicMaterial
              ref={(material) => {
                bands.current[i] = material;
              }}
              color={color}
              toneMapped={false}
            />
          </mesh>
          <mesh position-y={tank.top + 0.04}>
            <cylinderGeometry args={[0.04, 0.05, 0.1, 16]} />
            <meshStandardMaterial color="#3f3f46" metalness={1} roughness={0.3} />
          </mesh>
          <mesh position-y={tank.top + 0.11} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.05, 0.01, 8, 24]} />
            <meshStandardMaterial color="#52525b" metalness={1} roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* Particles wrap within a fixed volume, so skip culling against the initial bounds. */}
      <points ref={frost} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial color={vapor} size={0.028} transparent opacity={0.65} depthWrite={false} toneMapped={false} />
      </points>
    </group>
  );
}
