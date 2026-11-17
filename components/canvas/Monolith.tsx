"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Billboard, Text, useGLTF } from "@react-three/drei";
import { easing } from "maath";
import type { Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial } from "three";
import { useStationCulling } from "./useStationCulling";
import { principles } from "@/lib/content";
import { PALETTE, STATION, isPortrait, smoothstep } from "@/lib/world";
import { transient, useStore } from "@/store/useStore";

export const MONOLITH_URL = "/models/monolith.glb";
/** Self-hosted Draco decoder (copied from three/examples/jsm/libs/draco/gltf). */
export const DRACO_DECODER_PATH = "/draco/";

const LAYERS = ["Layer_0", "Layer_1", "Layer_2", "Layer_3"] as const;
const SPREAD = 0.38;

type MonolithGLTF = {
  nodes: Record<
    (typeof LAYERS)[number] | "Cap_Top" | "Cap_Bottom" | "Core" | "Base" | "Base_Ring" | "Halo",
    Mesh
  >;
  materials: {
    Glass: MeshPhysicalMaterial;
    Metal: MeshStandardMaterial;
    Matte: MeshStandardMaterial;
    Core: MeshStandardMaterial;
    Accent: MeshStandardMaterial;
  };
};

// Fetch and decode the model as soon as this chunk loads, before React asks.
useGLTF.preload(MONOLITH_URL, DRACO_DECODER_PATH);

/**
 * The hero piece. In the About section it explodes into four strata, one per
 * engineering principle; hovering a layer (or its DOM counterpart) highlights it.
 */
export function Monolith() {
  const { nodes, materials } = useGLTF(MONOLITH_URL, DRACO_DECODER_PATH) as unknown as MonolithGLTF;
  const setPrinciple = useStore((s) => s.setPrinciple);
  const setCursor = useStore((s) => s.setCursor);
  // Phones have no room beside the layers; the DOM list carries the names there.
  const size = useThree((s) => s.size);
  const showLabels = !isPortrait(size.width / size.height);

  // One glass material per layer so a single layer can glow on hover.
  const glass = useMemo(
    () =>
      LAYERS.map(() => {
        const material = materials.Glass.clone();
        material.emissive.set(PALETTE.accent);
        material.emissiveIntensity = 0;
        return material;
      }),
    [materials],
  );
  useEffect(() => () => glass.forEach((m) => m.dispose()), [glass]);

  const rest = useMemo(
    () => ({
      layers: LAYERS.map((name) => nodes[name].position.y),
      cap: nodes.Cap_Top.position.y,
      base: nodes.Base.position.y,
      ring: nodes.Base_Ring.position.y - nodes.Base.position.y,
    }),
    [nodes],
  );

  const root = useRef<Group>(null);
  const float = useRef<Group>(null);
  const layers = useRef<(Group | null)[]>([]);
  const labels = useRef<(Mesh & { fillOpacity: number; color: string })[]>([]);
  const capTop = useRef<Mesh>(null);
  const capBottom = useRef<Mesh>(null);
  const core = useRef<Mesh>(null);
  const halo = useRef<Mesh>(null);
  const base = useRef<Group>(null);
  const explode = useRef({ value: 0 });

  const visible = useStationCulling(root, STATION.monolith, 10);

  useFrame((state, delta) => {
    if (!visible.current || !root.current) return;
    const t = state.clock.elapsedTime;

    // Explode while the About section is on screen, then collapse on the way out.
    const target =
      smoothstep(0.15, 0.9, transient.stages[0].p) * (1 - smoothstep(0.05, 0.6, transient.stages[1].p));
    easing.damp(explode.current, "value", target, 0.35, delta);
    const e = explode.current.value;
    const active = useStore.getState().activePrinciple;

    layers.current.forEach((layer, i) => {
      if (!layer) return;
      const isActive = active === i;
      easing.damp(layer.position, "y", rest.layers[i] + (1.5 - i) * SPREAD * e, 0.25, delta);
      easing.damp(layer.position, "z", isActive ? 0.45 : 0, 0.2, delta);
      easing.damp(layer.rotation, "y", (i - 1.5) * 0.24 * e + (isActive ? -0.3 : 0), 0.3, delta);
      easing.damp(glass[i], "emissiveIntensity", isActive ? 0.45 : 0, 0.2, delta);

      const label = labels.current[i];
      if (label) {
        label.fillOpacity = smoothstep(0.45, 1, e) * (active === null || isActive ? 1 : 0.4);
        label.visible = showLabels && label.fillOpacity > 0.01;
        label.color = isActive ? PALETTE.accent : PALETTE.zinc400;
      }
    });

    const capOffset = (1.5 * SPREAD + 0.12) * e;
    capTop.current?.position.setY(rest.cap + capOffset);
    capBottom.current?.position.setY(-rest.cap - capOffset);
    core.current?.scale.setY(1 + 0.45 * e);
    base.current?.position.setY(rest.base - 0.5 * e);

    if (core.current) {
      (core.current.material as MeshStandardMaterial).emissiveIntensity = 5 + Math.sin(t * 2.2) * 1.2 + e * 2;
    }

    if (halo.current) {
      halo.current.rotation.set(Math.sin(t * 0.45) * 0.35, t * 0.3, Math.cos(t * 0.38) * 0.25);
      halo.current.scale.setScalar(1 + 0.3 * e);
    }

    if (float.current) float.current.position.y = Math.sin(t * 0.9) * 0.06;
    easing.damp(root.current.rotation, "y", transient.pointer.x * 0.35 + Math.sin(t * 0.25) * 0.08, 0.6, delta);
    easing.damp(root.current.rotation, "x", -transient.pointer.y * 0.08, 0.6, delta);
  });

  const onLayerOver = (i: number) => (e: ThreeEvent<PointerEvent>) => {
    if (explode.current.value < 0.5) return;
    e.stopPropagation();
    setPrinciple(i, "scene");
    setCursor("hover");
  };
  const onLayerOut = (i: number) => () => {
    // Leave a highlight the DOM list just took over alone.
    const { activePrinciple, principleSource } = useStore.getState();
    if (principleSource === "scene" && activePrinciple === i) setPrinciple(null, "scene");
    setCursor("default");
  };

  return (
    <group ref={root} position={[0, STATION.monolith, 0]}>
      <group ref={float}>
        {LAYERS.map((name, i) => (
          <group
            key={name}
            ref={(group) => {
              layers.current[i] = group;
            }}
            position={[0, rest.layers[i], 0]}
          >
            <mesh
              geometry={nodes[name].geometry}
              material={glass[i]}
              onPointerOver={onLayerOver(i)}
              onPointerOut={onLayerOut(i)}
            />
            <Billboard position={[1.08, 0, 0]}>
              <Text
                ref={(text: Mesh & { fillOpacity: number; color: string }) => {
                  labels.current[i] = text;
                }}
                font="/fonts/geist-mono-500.woff"
                fontSize={0.1}
                letterSpacing={0.14}
                anchorX="left"
                anchorY="middle"
                color={PALETTE.zinc400}
                fillOpacity={0}
              >
                {`0${i + 1}  ${principles[i].layer.toUpperCase()}`}
              </Text>
            </Billboard>
          </group>
        ))}
        <mesh ref={capTop} geometry={nodes.Cap_Top.geometry} material={materials.Metal} position-y={rest.cap} />
        <mesh ref={capBottom} geometry={nodes.Cap_Bottom.geometry} material={materials.Metal} position-y={-rest.cap} />
        <mesh ref={core} geometry={nodes.Core.geometry} material={materials.Core} />
        <mesh ref={halo} geometry={nodes.Halo.geometry} material={materials.Metal} />
      </group>
      <group ref={base} position-y={rest.base}>
        <mesh geometry={nodes.Base.geometry} material={materials.Matte} />
        <mesh geometry={nodes.Base_Ring.geometry} material={materials.Accent} position-y={rest.ring} />
      </group>
      {/* Inside the core: warms the caps, halo and plinth without a glare spot on the glass. */}
      <pointLight color={PALETTE.accent} intensity={5} distance={6} decay={2} />
    </group>
  );
}
