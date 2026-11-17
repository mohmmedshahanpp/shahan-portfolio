"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { easing } from "maath";
import {
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  OctahedronGeometry,
  Quaternion,
  Raycaster,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";
import { particleFragment, particleVertex } from "./shaders/particles";
import { PALETTE, STATION, smoothstep } from "@/lib/world";
import { transient, useStore } from "@/store/useStore";

const CHUNKS = 6;
const TOP = 9;
const BOTTOM = STATION.contact - 9;
const MAX_HALF_WIDTH = 36;

/**
 * Backdrop half-width at height y. The camera travels sideways along the
 * timeline and the gallery, so the field widens around those stations.
 */
function halfWidthAt(y: number) {
  const band = (center: number, radius: number) => 1 - smoothstep(radius * 0.6, radius, Math.abs(y - center));
  return 17 + 19 * band(STATION.work + 1.5, 11) + 7 * band(STATION.experience, 10);
}

/** Deterministic PRNG so the field is identical on every load. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Chunk = { matrices: Float32Array; seeds: Float32Array; count: number };

/**
 * Splits the field into vertical slabs. Each slab is one InstancedMesh with
 * its own bounding sphere, so three.js frustum-culls the slabs that are
 * off-screen (e.g. the contact slab while you're reading the hero).
 */
function buildChunks(total: number): Chunk[] {
  const random = mulberry32(1337);
  const slab = (TOP - BOTTOM) / CHUNKS;
  const matrix = new Matrix4();
  const rotation = new Quaternion();
  const point = new Vector3();
  const scale = new Vector3();
  const buckets = Array.from({ length: CHUNKS }, () => ({ matrices: [] as number[], seeds: [] as number[] }));

  for (let placed = 0; placed < total; ) {
    const y = TOP - random() * (TOP - BOTTOM);
    if (random() < 0.82) {
      // Deep backdrop behind every station. Sampling the widest band and
      // rejecting outside the local width keeps density even everywhere.
      const x = (random() * 2 - 1) * MAX_HALF_WIDTH;
      if (Math.abs(x) > halfWidthAt(y)) continue;
      point.set(x, y, -3 - random() * 19);
    } else {
      // Sparse foreground at the edges for parallax depth.
      const side = random() < 0.5 ? -1 : 1;
      point.set(side * (7 + random() * 9), y, -3 + random() * 7);
    }
    const size = 0.025 + random() ** 3 * 0.09;
    const bucket = buckets[Math.min(CHUNKS - 1, Math.floor((TOP - y) / slab))];
    bucket.matrices.push(...matrix.compose(point, rotation, scale.setScalar(size)).elements);
    bucket.seeds.push(random());
    placed++;
  }

  return buckets.map(({ matrices, seeds }) => ({
    matrices: Float32Array.from(matrices),
    seeds: Float32Array.from(seeds),
    count: seeds.length,
  }));
}

export function ParticleField() {
  const quality = useStore((s) => s.quality);
  const total = quality === "high" ? 4200 : 1500;
  const camera = useThree((s) => s.camera);

  const chunks = useMemo(() => buildChunks(total), [total]);
  const geometries = useMemo(() => {
    const base = new OctahedronGeometry(1, 0);
    return chunks.map((chunk) => {
      const geometry = base.clone();
      geometry.setAttribute("aSeed", new InstancedBufferAttribute(chunk.seeds, 1));
      return geometry;
    });
  }, [chunks]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: particleVertex,
        fragmentShader: particleFragment,
        uniforms: {
          uTime: { value: 0 },
          uRayOrigin: { value: new Vector3() },
          uRayDir: { value: new Vector3(0, 0, -1) },
          uRadius: { value: 1.6 },
          uStrength: { value: 0 },
          uStretch: { value: 0 },
          uColor: { value: new Color(PALETTE.zinc500) },
          uHot: { value: new Color(PALETTE.accent).multiplyScalar(3) },
          uFogColor: { value: new Color(PALETTE.ink) },
          uFogNear: { value: 9 },
          uFogFar: { value: 38 },
        },
      }),
    [],
  );

  useEffect(
    () => () => {
      geometries.forEach((g) => g.dispose());
    },
    [geometries],
  );
  useEffect(() => () => material.dispose(), [material]);

  const meshes = useRef<(InstancedMesh | null)[]>([]);
  useLayoutEffect(() => {
    meshes.current.forEach((mesh, i) => {
      if (!mesh) return;
      mesh.instanceMatrix.array.set(chunks[i].matrices);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      // Leave room for drift and pointer displacement.
      if (mesh.boundingSphere) mesh.boundingSphere.radius += 1.5;
    });
  }, [chunks]);

  const raycaster = useMemo(() => new Raycaster(), []);
  const pointer = useMemo(() => new Vector2(), []);
  const ease = useMemo(() => ({ strength: 0, stretch: 0 }), []);

  // Every chunk shares one material; the frame loop writes its uniforms here.
  const uniforms = useRef<ShaderMaterial["uniforms"] | null>(null);
  useLayoutEffect(() => {
    uniforms.current = material.uniforms;
  }, [material]);

  useFrame((state, delta) => {
    const u = uniforms.current;
    if (!u) return;
    u.uTime.value = state.clock.elapsedTime;

    // Smoothed pointer -> world ray, consumed by the vertex shader.
    easing.damp2(pointer, [transient.pointer.x, transient.pointer.y], 0.12, delta);
    raycaster.setFromCamera(pointer, camera);
    u.uRayOrigin.value.copy(raycaster.ray.origin);
    u.uRayDir.value.copy(raycaster.ray.direction);

    easing.damp(ease, "strength", transient.pointer.active ? 1 : 0, 0.4, delta);
    easing.damp(ease, "stretch", Math.min(Math.abs(transient.scroll.velocity) * 0.015, 2.5), 0.2, delta);
    u.uStrength.value = ease.strength;
    u.uStretch.value = ease.stretch;
  });

  return (
    <>
      {chunks.map((chunk, i) => (
        <instancedMesh
          key={`${total}-${i}`}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          args={[geometries[i], material, chunk.count]}
        />
      ))}
    </>
  );
}
