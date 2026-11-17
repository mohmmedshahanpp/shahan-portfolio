"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  EdgesGeometry,
  Matrix4,
  Quaternion,
  Sphere,
  Vector3,
  type InstancedMesh,
  type Mesh,
  type MeshBasicMaterial,
} from "three";
import type { ArtifactProps } from "./types";
import { clamp } from "@/lib/world";

const COURSES = 8;
const BRICKS = COURSES * 2;
const BRICK = { long: 0.56, high: 0.11, deep: 0.16 };
const COURSE_HEIGHT = BRICK.high + 0.012;
const BASE_Y = -0.55;
const TOWER_HEIGHT = COURSES * COURSE_HEIGHT;
/** One build: bricks drop in, the tower stands, then it clears from the top. */
const CYCLE = 7.5;
const DROP_EVERY = 0.24;
const FALL = 0.45;

/** Log-cabin coursing: each course is a pair of bricks, turned 90° from the one below. */
const POSES = Array.from({ length: BRICKS }, (_, j) => {
  const course = Math.floor(j / 2);
  const side = j % 2 ? 1 : -1;
  const y = BASE_Y + course * COURSE_HEIGHT + BRICK.high / 2;
  return course % 2 ? { x: side * 0.2, y, z: 0, turn: Math.PI / 2 } : { x: 0, y, z: side * 0.2, turn: 0 };
});

function easeOutBounce(x: number) {
  const n = 7.5625;
  const d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) {
    const k = x - 1.5 / d;
    return n * k * k + 0.75;
  }
  if (x < 2.5 / d) {
    const k = x - 2.25 / d;
    return n * k * k + 0.9375;
  }
  const k = x - 2.625 / d;
  return n * k * k + 0.984375;
}

const matrix = new Matrix4();
const position = new Vector3();
const rotation = new Quaternion();
const scale = new Vector3();
const UP = new Vector3(0, 1, 0);

/** FixBrix: a tower raised course by course inside its blueprint, then cleared and raised again. */
export function BricksArtifact({ glow, motion }: ArtifactProps) {
  const bricks = useRef<InstancedMesh>(null);
  const flash = useRef<Mesh>(null);
  const blueprint = useMemo(() => {
    const box = new BoxGeometry(BRICK.long, TOWER_HEIGHT, BRICK.long);
    const edges = new EdgesGeometry(box);
    box.dispose();
    return edges;
  }, []);
  useEffect(() => () => blueprint.dispose(), [blueprint]);

  useLayoutEffect(() => {
    // Bricks fall from above the tower, so cover the whole drop.
    if (bricks.current) bricks.current.boundingSphere = new Sphere(new Vector3(0, 0.2, 0), 1.7);
  }, []);

  useFrame(({ clock }) => {
    const mesh = bricks.current;
    if (!mesh || !motion.current.visible) return;
    const t = clock.elapsedTime % CYCLE;
    let landed = -1;
    for (let j = 0; j < BRICKS; j++) {
      const pose = POSES[j];
      const drop = clamp((t - j * DROP_EVERY) / FALL, 0, 1);
      if (drop >= 1) landed = j;
      const clear = clamp((t - (CYCLE - 1.1) - (BRICKS - 1 - j) * 0.035) / 0.3, 0, 1);
      const size = drop > 0 ? 1 - clear : 0;
      // A click jolts the whole tower.
      const jolt = motion.current.pulse * 0.12 * ((j % 3) + 1);
      position.set(pose.x, pose.y + (1 - easeOutBounce(drop)) * 1.1 + jolt, pose.z);
      rotation.setFromAxisAngle(UP, pose.turn);
      mesh.setMatrixAt(j, matrix.compose(position, rotation, scale.setScalar(Math.max(size, 0.0001))));
    }
    mesh.instanceMatrix.needsUpdate = true;

    if (flash.current) {
      const pose = POSES[Math.max(landed, 0)];
      const since = t - (landed * DROP_EVERY + FALL);
      flash.current.position.set(pose.x, pose.y, pose.z);
      flash.current.rotation.y = pose.turn;
      (flash.current.material as MeshBasicMaterial).opacity = landed < 0 ? 0 : Math.max(0, 1 - since * 2.5) * 0.85;
    }
  });

  return (
    <group>
      <mesh position-y={BASE_Y - 0.02}>
        <boxGeometry args={[0.72, 0.04, 0.72]} />
        <meshStandardMaterial color="#121215" metalness={0.7} roughness={0.4} />
      </mesh>
      <lineSegments geometry={blueprint} position-y={BASE_Y + TOWER_HEIGHT / 2}>
        <lineBasicMaterial color={glow} transparent opacity={0.28} toneMapped={false} />
      </lineSegments>
      <instancedMesh ref={bricks} args={[undefined, undefined, BRICKS]}>
        <boxGeometry args={[BRICK.long, BRICK.high, BRICK.deep]} />
        <meshStandardMaterial color="#2a2a30" metalness={0.2} roughness={0.55} />
      </instancedMesh>
      <mesh ref={flash}>
        <boxGeometry args={[BRICK.long + 0.02, BRICK.high + 0.02, BRICK.deep + 0.02]} />
        <meshBasicMaterial color={glow} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
