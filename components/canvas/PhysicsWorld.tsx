"use client";

import { use, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Grid } from "@react-three/drei";
import {
  CuboidCollider,
  InstancedRigidBodies,
  Physics,
  RigidBody,
  RoundCuboidCollider,
  useBeforePhysicsStep,
  type InstancedRigidBodyProps,
  type RapierRigidBody,
} from "@react-three/rapier";
import {
  Euler,
  InstancedBufferAttribute,
  Matrix4,
  MeshPhysicalMaterial,
  Plane,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  Vector2,
  Vector3,
  type CanvasTexture,
  type Group,
  type InstancedMesh,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ATLAS_COLS, ATLAS_ROWS, BADGE_FACE, loadBadgeAtlas } from "./badgeAtlas";
import { useStationCulling } from "./useStationCulling";
import { playSound } from "@/lib/audio";
import { sections, skills } from "@/lib/content";
import { BADGE, PALETTE, STATION, TRAY, clamp, trayHalfDepth, trayHalfWidth, type Vec3 } from "@/lib/world";
import { transient, useStore } from "@/store/useStore";

type Bodies = RefObject<(RapierRigidBody | null)[] | null>;
type TraySize = { halfWidth: number; halfDepth: number };

const STACK_INDEX = sections.findIndex(({ id }) => id === "stack");

/**
 * Deterministic spawn pose above the tray. Golden-ratio sequences scatter
 * the badges evenly across the floor instead of stacking them in columns,
 * and each one starts a little higher, so they rain in rather than collide.
 */
function spawnPose(i: number, { halfWidth, halfDepth }: TraySize): { position: Vec3; rotation: Vec3 } {
  const spread = Math.max(0, halfWidth - BADGE.w / 2 - 0.15);
  const u = (i * 0.618034) % 1;
  const v = (i * 0.381966 + 0.5) % 1;
  return {
    position: [(u * 2 - 1) * spread, TRAY.floorY + 3 + i * 0.55, (v - 0.5) * 2 * (halfDepth - 0.6)],
    rotation: [(i * 1.7) % Math.PI, (i * 2.3) % Math.PI, (i * 0.9) % Math.PI],
  };
}

const euler = new Euler();
const quaternion = new Quaternion();
const direction = new Vector3();

/** Radial impulse: everything near `origin` is thrown up and outward. */
function blast(bodies: Bodies, origin: Vector3, strength: number, radius: number) {
  bodies.current?.forEach((body) => {
    if (!body) return;
    const p = body.translation();
    direction.set(p.x - origin.x, p.y - origin.y, p.z - origin.z);
    const falloff = 1 - direction.length() / radius;
    if (falloff <= 0) return;
    direction.normalize();
    direction.y += 0.9;
    direction.normalize();
    const impulse = body.mass() * falloff * strength;
    body.applyImpulse({ x: direction.x * impulse * 9, y: direction.y * impulse * 11, z: direction.z * impulse * 4 }, true);
    const spin = body.mass() * strength * 2.5;
    body.applyTorqueImpulse(
      { x: (Math.random() - 0.5) * spin, y: (Math.random() - 0.5) * spin, z: (Math.random() - 0.5) * spin },
      true,
    );
  });
}

function respawn(bodies: Bodies, tray: TraySize) {
  bodies.current?.forEach((body, i) => {
    if (!body) return;
    const { position, rotation } = spawnPose(i, tray);
    body.setTranslation({ x: position[0], y: position[1], z: position[2] }, true);
    body.setRotation(quaternion.setFromEuler(euler.set(...rotation)), true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  });
}

/**
 * Rounded body plus a label quad on each face, merged into one geometry with
 * two groups (body, labels): one draw call per material for all badges.
 */
function createBadgeGeometry() {
  const labelWidth = BADGE.w - 2 * BADGE.r - 0.02;
  const labelHeight = labelWidth / 4;
  const body = new RoundedBoxGeometry(BADGE.w, BADGE.h, BADGE.d, 3, BADGE.r);
  // RoundedBoxGeometry is non-indexed, and merging requires every part to match.
  const labelQuad = () => new PlaneGeometry(labelWidth, labelHeight).toNonIndexed();
  const front = labelQuad().translate(0, 0, BADGE.d / 2 + 0.0015);
  const back = labelQuad().rotateY(Math.PI).translate(0, 0, -BADGE.d / 2 - 0.0015);
  const labels = mergeGeometries([front, back]);
  const geometry = labels && mergeGeometries([body, labels], true);
  [body, front, back, labels].forEach((g) => g?.dispose());
  if (!geometry) throw new Error("Could not merge badge geometry");
  // Per-instance atlas cell, read by the label material.
  geometry.setAttribute("aCell", new InstancedBufferAttribute(Float32Array.from(skills, (_, i) => i), 1));
  return geometry;
}

function createBadgeMaterials(atlas: CanvasTexture) {
  const surface = { roughness: 0.38, metalness: 0.15, clearcoat: 0.7, clearcoatRoughness: 0.2 };
  const body = new MeshPhysicalMaterial({ color: BADGE_FACE, ...surface });
  const label = new MeshPhysicalMaterial({ map: atlas, ...surface });
  label.onBeforeCompile = (shader) => {
    shader.uniforms.uAtlasGrid = { value: new Vector2(ATLAS_COLS, ATLAS_ROWS) };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aCell;\nuniform vec2 uAtlasGrid;")
      .replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
        vec2 atlasCell = vec2(mod(aCell, uAtlasGrid.x), floor(aCell / uAtlasGrid.x));
        vMapUv = (vec2(atlasCell.x, uAtlasGrid.y - 1.0 - atlasCell.y) + uv) / uAtlasGrid;`,
      );
  };
  return { body, label };
}

function Tray({ tray: { halfWidth, halfDepth: depth } }: { tray: TraySize }) {
  const height = (TRAY.ceilingY - TRAY.floorY) / 2;
  const centerY = (TRAY.ceilingY + TRAY.floorY) / 2;
  const surface = { friction: 0.8, restitution: 0.25 };
  return (
    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider args={[halfWidth + 1, 0.5, depth + 1]} position={[0, TRAY.floorY - 0.5, 0]} {...surface} />
      <CuboidCollider args={[halfWidth + 1, 0.5, depth + 1]} position={[0, TRAY.ceilingY + 0.5, 0]} {...surface} />
      <CuboidCollider args={[0.5, height, depth + 1]} position={[-halfWidth - 0.5, centerY, 0]} {...surface} />
      <CuboidCollider args={[0.5, height, depth + 1]} position={[halfWidth + 0.5, centerY, 0]} {...surface} />
      <CuboidCollider args={[halfWidth + 1, height, 0.5]} position={[0, centerY, -depth - 0.5]} {...surface} />
      <CuboidCollider args={[halfWidth + 1, height, 0.5]} position={[0, centerY, depth + 0.5]} {...surface} />
    </RigidBody>
  );
}

type Press = { index: number; x: number; y: number; time: number; point: Vector3; listeners: AbortController };
type Drag = { index: number; plane: Plane; offset: Vector3 };

function SkillBadges({ tray }: { tray: TraySize }) {
  const atlas = use(loadBadgeAtlas());
  const camera = useThree((s) => s.camera);
  const setCursor = useStore((s) => s.setCursor);

  const bodies = useRef<(RapierRigidBody | null)[]>(null);
  const mesh = useRef<InstancedMesh>(null);
  const trayRef = useRef(tray);
  const hovering = useRef(false);
  const press = useRef<Press | null>(null);
  const drag = useRef<Drag | null>(null);

  const geometry = useMemo(() => createBadgeGeometry(), []);
  const materials = useMemo(() => createBadgeMaterials(atlas), [atlas]);
  // Stable identity matters: R3F rebuilds the mesh whenever an `args` entry changes.
  const materialGroups = useMemo(() => [materials.body, materials.label], [materials]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(
    () => () => {
      materials.body.dispose();
      materials.label.dispose();
    },
    [materials],
  );

  const [instances] = useState<InstancedRigidBodyProps[]>(() =>
    skills.map((skill, i) => ({ key: skill.name, ...spawnPose(i, tray) })),
  );
  const colliderNodes = useMemo(
    () => [
      <RoundCuboidCollider
        key="badge"
        args={[BADGE.w / 2 - BADGE.r, BADGE.h / 2 - BADGE.r, BADGE.d / 2 - BADGE.r, BADGE.r]}
        friction={0.7}
        restitution={0.3}
      />,
    ],
    [],
  );

  // Rapier doesn't sync transforms while paused, so place instances ourselves
  // or they'd all render at the origin until the simulation first runs.
  useLayoutEffect(() => {
    const matrix = new Matrix4();
    instances.forEach((instance, i) => {
      const [x, y, z] = instance.position as Vec3;
      quaternion.setFromEuler(euler.set(...(instance.rotation as Vec3)));
      mesh.current?.setMatrixAt(i, matrix.compose(direction.set(x, y, z), quaternion, new Vector3(1, 1, 1)));
    });
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  }, [instances]);

  // Rebuilt walls may cut through badges, so respawn when the tray resizes.
  useEffect(() => {
    if (trayRef.current === tray) return;
    trayRef.current = tray;
    respawn(bodies, tray);
  }, [tray]);

  useEffect(() => {
    const origin = new Vector3(0, TRAY.floorY - 1, 0);
    const offScatter = useStore.subscribe(
      (s) => s.scatterSignal,
      () => blast(bodies, origin, 1.25, trayRef.current.halfWidth * 2 + 2),
    );
    const offReset = useStore.subscribe(
      (s) => s.resetSignal,
      () => respawn(bodies, trayRef.current),
    );
    return () => {
      offScatter();
      offReset();
    };
  }, []);

  // Dragging drives the body's velocity toward the pointer, so it stays fully
  // dynamic: it shoves other badges around and keeps its momentum when released.
  const raycaster = useMemo(() => new Raycaster(), []);
  const ndc = useMemo(() => new Vector2(), []);
  const hit = useMemo(() => new Vector3(), []);
  useBeforePhysicsStep(() => {
    const active = drag.current;
    const body = active && bodies.current?.[active.index];
    if (!active || !body) return;
    raycaster.setFromCamera(ndc.set(transient.pointer.x, transient.pointer.y), camera);
    if (!raycaster.ray.intersectPlane(active.plane, hit)) return;
    const limit = trayRef.current.halfWidth - BADGE.w / 2 - 0.05;
    const x = clamp(hit.x - active.offset.x, -limit, limit);
    const y = clamp(hit.y - active.offset.y, TRAY.floorY + 0.35, TRAY.ceilingY - 1);
    const p = body.translation();
    body.setLinvel({ x: (x - p.x) * 16, y: (y - p.y) * 16, z: -p.z * 6 }, true);
    const w = body.angvel();
    body.setAngvel({ x: w.x * 0.85, y: w.y * 0.85, z: w.z * 0.85 }, true);
  });

  // Moving instances invalidate the cached bounding sphere used for culling.
  useFrame(({ camera: { position } }) => {
    if (mesh.current && Math.abs(position.y - STATION.stack) < 10) mesh.current.computeBoundingSphere();
  });

  const endPress = (event: PointerEvent, cancelled: boolean) => {
    const current = press.current;
    press.current = null;
    current?.listeners.abort();
    if (drag.current) {
      drag.current = null;
      setCursor(hovering.current ? "drag" : "default");
    }
    if (!current || cancelled) return;
    // A press that barely moved is a click/tap: scatter the neighbourhood.
    const moved = Math.hypot(event.clientX - current.x, event.clientY - current.y);
    if (moved < 6 && performance.now() - current.time < 350) {
      blast(bodies, current.point, 1, 3.6);
      playSound("pop");
    }
  };

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    const index = e.instanceId;
    const body = index === undefined ? undefined : bodies.current?.[index];
    if (index === undefined || !body) return;
    e.stopPropagation();

    const listeners = new AbortController();
    window.addEventListener("pointerup", (event) => endPress(event, false), { signal: listeners.signal });
    window.addEventListener("pointercancel", (event) => endPress(event, true), { signal: listeners.signal });
    press.current = {
      index,
      x: e.nativeEvent.clientX,
      y: e.nativeEvent.clientY,
      time: performance.now(),
      point: e.point.clone(),
      listeners,
    };

    // Touch keeps native scrolling, so badges are tap-only there.
    if (e.nativeEvent.pointerType !== "mouse") return;
    const p = body.translation();
    drag.current = {
      index,
      plane: new Plane(new Vector3(0, 0, 1), -e.point.z),
      offset: new Vector3(e.point.x - p.x, e.point.y - p.y, 0),
    };
    setCursor("grabbing");
    playSound("tick");
  };

  return (
    <InstancedRigidBodies
      ref={bodies}
      instances={instances}
      colliders={false}
      colliderNodes={colliderNodes}
      ccd
      linearDamping={0.2}
      angularDamping={0.35}
    >
      <instancedMesh
        ref={mesh}
        args={[geometry, materialGroups, skills.length]}
        onPointerDown={onPointerDown}
        onPointerOver={(e) => {
          e.stopPropagation();
          hovering.current = true;
          if (!drag.current) setCursor("drag");
        }}
        onPointerOut={() => {
          hovering.current = false;
          if (!drag.current) setCursor("default");
        }}
      />
    </InstancedRigidBodies>
  );
}

/**
 * Stack section: skill badges simulated with Rapier (WASM). Drag and fling
 * them with a mouse, click or tap to scatter. The simulation only steps while
 * the station is on screen.
 */
export function PhysicsWorld() {
  const size = useThree((s) => s.size);
  // Snap to quarter units so a drag-resize doesn't rebuild the tray every pixel.
  const aspect = size.width / size.height;
  const halfWidth = Math.floor(trayHalfWidth(aspect) * 4) / 4;
  const halfDepth = trayHalfDepth(aspect);
  const tray = useMemo(() => ({ halfWidth, halfDepth }), [halfWidth, halfDepth]);
  const [running, setRunning] = useState(false);
  const runningRef = useRef(false);
  const group = useRef<Group>(null);
  // Tight enough that the hero camera (lower on phones) never sees badges waiting to drop.
  useStationCulling(group, STATION.stack, 10);

  // Simulate from the moment the camera heads here until it has fully left.
  useFrame(() => {
    const next = transient.stages[STACK_INDEX - 1].p > 0.02 && transient.stages[STACK_INDEX].p < 0.98;
    if (next === runningRef.current) return;
    runningRef.current = next;
    setRunning(next);
  });

  return (
    <group ref={group}>
      <Physics gravity={[0, -14, 0]} paused={!running}>
        <Tray key={`${halfWidth}:${halfDepth}`} tray={tray} />
        <SkillBadges tray={tray} />
      </Physics>
      <Grid
        position={[0, TRAY.floorY + 0.003, 0]}
        args={[30, 30]}
        cellSize={0.4}
        cellThickness={0.6}
        cellColor={PALETTE.zinc800}
        sectionSize={2}
        sectionThickness={1}
        sectionColor={PALETTE.zinc700}
        fadeDistance={28}
        fadeStrength={1.3}
        infiniteGrid
      />
    </group>
  );
}
