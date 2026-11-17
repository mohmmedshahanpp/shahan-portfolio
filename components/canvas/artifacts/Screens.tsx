"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Color,
  InstancedBufferAttribute,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector3,
  type InstancedMesh,
  type MeshBasicMaterial,
} from "three";
import type { ArtifactProps } from "./types";

const COLUMNS = 8;
const ROWS = 3;
const COUNT = COLUMNS * ROWS;
const RADIUS = 0.62;
const SCREEN = { w: 0.42, h: 0.26, gap: 0.05 };
const TOWER_HEIGHT = ROWS * (SCREEN.h + SCREEN.gap) + 0.04;
/** Seconds between emergency shutdowns. */
const SHUTDOWN_EVERY = 11;

const screenVertex = /* glsl */ `
  attribute float aSeed;
  varying vec2 vUv;
  varying float vSeed;
  void main() {
    vUv = uv;
    vSeed = aSeed;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const screenFragment = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying float vSeed;

  float hash(float n) { return fract(sin(n) * 43758.5453); }

  void main() {
    // Every screen switches channel on its own clock, flashing as it cuts.
    float clock = uTime * 0.55 + vSeed * 9.0;
    float channel = floor(clock);
    float h = hash(channel * 12.9898 + vSeed * 78.233);
    vec3 tint = mix(uColor, vec3(0.75, 0.85, 1.0), h * 0.4);
    float bands = 0.5 + 0.5 * sin((vUv.x * 1.4 + vUv.y) * (6.0 + h * 8.0) + uTime * (0.8 + h * 2.0));
    float blocks = step(0.55, hash(floor(vUv.x * 6.0) + floor(vUv.y * 4.0) * 7.0 + channel));
    float scan = 0.82 + 0.18 * sin(vUv.y * 140.0);
    float flash = exp(-fract(clock) * 18.0);
    vec2 edge = smoothstep(vec2(0.0), vec2(0.06), vUv) * smoothstep(vec2(1.0), vec2(0.94), vUv);
    vec3 color = tint * (0.25 + 0.55 * bands + 0.3 * blocks) * scan + flash * 0.9;
    gl_FragColor = vec4(color * edge.x * edge.y * uPower * 1.1, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function screenLayout() {
  const matrices = new Float32Array(COUNT * 16);
  const seeds = new Float32Array(COUNT);
  const matrix = new Matrix4();
  const rotation = new Quaternion();
  const position = new Vector3();
  const scale = new Vector3(1, 1, 1);
  const up = new Vector3(0, 1, 0);
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLUMNS; col++) {
      const i = row * COLUMNS + col;
      // Alternate rows sit half a screen over, like a video wall laid in bond.
      const angle = ((col + (row % 2) * 0.5) / COLUMNS) * Math.PI * 2;
      position.set(Math.sin(angle) * RADIUS, (row - (ROWS - 1) / 2) * (SCREEN.h + SCREEN.gap), Math.cos(angle) * RADIUS);
      rotation.setFromAxisAngle(up, angle);
      matrix.compose(position, rotation, scale).toArray(matrices, i * 16);
      seeds[i] = ((i * 7919) % 101) / 101;
    }
  }
  return { matrices, seeds };
}

/**
 * Ajfan StoreFlix: a tower of screens, each switching channel on its own,
 * with a periodic emergency shutdown, the real-time controls the platform had.
 */
export function ScreensArtifact({ color, glow, motion }: ArtifactProps) {
  const screens = useRef<InstancedMesh>(null);
  const alarm = useRef<MeshBasicMaterial>(null);
  const layout = useMemo(() => screenLayout(), []);
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(SCREEN.w, SCREEN.h);
    plane.setAttribute("aSeed", new InstancedBufferAttribute(layout.seeds, 1));
    return plane;
  }, [layout]);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: screenVertex,
        fragmentShader: screenFragment,
        uniforms: { uTime: { value: 0 }, uPower: { value: 1 }, uColor: { value: color.clone() } },
      }),
    [color],
  );
  const red = useMemo(() => new Color("#ff2d2d").multiplyScalar(4), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useLayoutEffect(() => {
    const mesh = screens.current;
    if (!mesh) return;
    mesh.instanceMatrix.array.set(layout.matrices);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [layout]);

  useFrame(({ clock }) => {
    const mesh = screens.current;
    if (!mesh || !motion.current.visible) return;
    const t = clock.elapsedTime;
    const cycle = (t + 2) % SHUTDOWN_EVERY;
    const outage = cycle - (SHUTDOWN_EVERY - 1.8);
    let power = 1;
    if (outage > 0) {
      if (outage < 0.12) power = 1 - outage / 0.12;
      else if (outage < 1.1) power = 0;
      else if (outage < 1.5) power = Math.sin(t * 60) > 0 ? 0.8 : 0.1;
    }
    const uniforms = (mesh.material as ShaderMaterial).uniforms;
    uniforms.uTime.value = t;
    uniforms.uPower.value = power + motion.current.pulse * 0.8;
    if (alarm.current) alarm.current.color.copy(outage > 0 && outage < 1.5 ? red : glow);
  });

  return (
    <group>
      <instancedMesh ref={screens} args={[geometry, material, COUNT]} />
      <mesh>
        <cylinderGeometry args={[0.585, 0.585, TOWER_HEIGHT, 48]} />
        <meshStandardMaterial color="#111114" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position-y={TOWER_HEIGHT / 2 + 0.01} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.64, 0.012, 8, 96]} />
        <meshBasicMaterial ref={alarm} color={glow} toneMapped={false} />
      </mesh>
      <mesh position-y={-TOWER_HEIGHT / 2 - 0.01} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.64, 0.012, 8, 96]} />
        <meshBasicMaterial color={glow} toneMapped={false} />
      </mesh>
    </group>
  );
}
