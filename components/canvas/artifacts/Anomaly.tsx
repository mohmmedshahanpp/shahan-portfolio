"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3, type InstancedMesh, type Mesh } from "three";
import type { ArtifactProps } from "./types";
import { PALETTE } from "@/lib/world";

const POINTS = 110;
const ENVELOPE = 0.85;
/** Readings that don't fit the pattern, well outside the cluster. */
const OUTLIERS: [number, number, number][] = [
  [0.78, 0.36, 0.14],
  [-0.58, -0.52, 0.46],
  [0.16, 0.72, -0.56],
];

/** Deterministic, roughly Gaussian cluster: normal behaviour. */
function clusterMatrices() {
  const matrices = new Float32Array(POINTS * 16);
  const matrix = new Matrix4();
  const point = new Vector3();
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // The sum of three uniforms approximates a normal distribution.
  const gauss = () => (random() + random() + random() - 1.5) * 0.34;
  for (let i = 0; i < POINTS; i++) {
    point.set(gauss(), gauss() * 0.8, gauss());
    const size = 0.7 + random() * 0.6;
    matrix.makeScale(size, size, size).setPosition(point).toArray(matrices, i * 16);
  }
  return matrices;
}

/** Dashed lines measuring each outlier's distance from the cluster. */
function distanceLines() {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(OUTLIERS.flatMap((p) => [0, 0, 0, ...p]), 3));
  return geometry;
}

/** DJS Aspire: a tight cluster of normal readings, a few anomalies, and a scan sweeping for them. */
export function AnomalyArtifact({ glow, motion }: ArtifactProps) {
  const cluster = useRef<InstancedMesh>(null);
  const outliers = useRef<(Mesh | null)[]>([]);
  const scan = useRef<Mesh>(null);
  const matrices = useMemo(() => clusterMatrices(), []);
  const lines = useMemo(() => distanceLines(), []);

  useLayoutEffect(() => {
    const mesh = cluster.current;
    if (!mesh) return;
    mesh.instanceMatrix.array.set(matrices);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [matrices]);

  useFrame(({ clock }) => {
    if (!motion.current.visible) return;
    const t = clock.elapsedTime;
    const sweep = Math.sin(t * 0.9);
    const scanY = sweep * 0.7;
    outliers.current.forEach((outlier, i) => {
      if (!outlier) return;
      // Each anomaly flares as the scan passes its height, on top of a slow heartbeat.
      const caught = Math.exp(-((OUTLIERS[i][1] - scanY) ** 2) * 40);
      const beat = 0.5 + 0.5 * Math.sin(t * 3 + i * 2.1);
      outlier.scale.setScalar(1 + beat * 0.3 + caught * 0.9 + motion.current.pulse);
    });
    if (scan.current) {
      // The scan ring hugs a sphere: widest at the equator, small at the poles.
      scan.current.position.y = scanY;
      scan.current.scale.setScalar(Math.sqrt(Math.max(ENVELOPE ** 2 - scanY ** 2, 0.01)));
    }
  });

  return (
    <group>
      <instancedMesh ref={cluster} args={[undefined, undefined, POINTS]}>
        <icosahedronGeometry args={[0.028, 0]} />
        <meshStandardMaterial color={PALETTE.zinc300} roughness={0.45} metalness={0.3} />
      </instancedMesh>
      <mesh>
        <icosahedronGeometry args={[0.5, 1]} />
        <meshBasicMaterial color={PALETTE.zinc600} wireframe transparent opacity={0.22} />
      </mesh>
      {OUTLIERS.map((position, i) => (
        <group key={i} position={position}>
          <mesh
            ref={(mesh) => {
              outliers.current[i] = mesh;
            }}
          >
            <sphereGeometry args={[0.045, 20, 20]} />
            <meshBasicMaterial color={glow} toneMapped={false} />
          </mesh>
          <mesh scale={2.6}>
            <sphereGeometry args={[0.045, 16, 16]} />
            <meshBasicMaterial color={glow} transparent opacity={0.14} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <lineSegments geometry={lines}>
        <lineBasicMaterial color={glow} transparent opacity={0.35} toneMapped={false} />
      </lineSegments>
      <mesh ref={scan} rotation-x={Math.PI / 2}>
        <torusGeometry args={[1, 0.006, 6, 96]} />
        <meshBasicMaterial color={glow} transparent opacity={0.55} toneMapped={false} />
      </mesh>
    </group>
  );
}
