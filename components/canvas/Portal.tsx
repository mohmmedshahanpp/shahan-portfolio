"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { easing } from "maath";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  ShaderMaterial,
  Sphere,
  Vector3,
  type Group,
  type Mesh,
  type PointLight,
  type Points,
} from "three";
import { motesFragment, motesVertex, vortexFragment, vortexVertex } from "./shaders/portal";
import { useStationCulling } from "./useStationCulling";
import { playSound } from "@/lib/audio";
import { PALETTE, STATION, portalTransform } from "@/lib/world";
import { transient, useStore } from "@/store/useStore";

const MOTE_COUNT = 900;

function createMotes() {
  const geometry = new BufferGeometry();
  const attribute = (fill: (i: number) => number) =>
    new BufferAttribute(Float32Array.from({ length: MOTE_COUNT }, (_, i) => fill(i)), 1);
  // Positions are computed in the shader; this only sets the draw count.
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(MOTE_COUNT * 3), 3));
  geometry.setAttribute("aAngle", attribute((i) => (i * 2.399963) % (Math.PI * 2)));
  geometry.setAttribute("aRadius", attribute((i) => 2.2 + ((i * 7919) % 1000) / 1000 * 3));
  geometry.setAttribute("aSpeed", attribute((i) => 0.05 + ((i * 104729) % 1000) / 1000 * 0.08));
  geometry.setAttribute("aSeed", attribute((i) => ((i * 15485863) % 1000) / 1000));
  geometry.boundingSphere = new Sphere(new Vector3(), 6);
  return geometry;
}

/**
 * Contact section: a vortex that answers the terminal. Every keystroke adds
 * energy (see Terminal), which decays here each frame.
 */
export function Portal() {
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const { position, scale } = portalTransform(size.width / size.height);
  const setCursor = useStore((s) => s.setCursor);

  const group = useRef<Group>(null);
  const disc = useRef<Mesh>(null);
  const dust = useRef<Points>(null);
  const light = useRef<PointLight>(null);
  const hovered = useRef(false);
  const visible = useStationCulling(group, STATION.contact, 11);

  const accent = useMemo(() => new Color(PALETTE.accent), []);
  const vortex = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: vortexVertex,
        fragmentShader: vortexFragment,
        uniforms: {
          uTime: { value: 0 },
          uEnergy: { value: 0 },
          uColor: { value: accent.clone().multiplyScalar(1.6) },
          uDeep: { value: new Color("#1a0c06") },
        },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [accent],
  );
  const motes = useMemo(() => createMotes(), []);
  const moteMaterial = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: motesVertex,
        fragmentShader: motesFragment,
        uniforms: {
          uTime: { value: 0 },
          uEnergy: { value: 0 },
          uPixelRatio: { value: 1 },
          uColor: { value: accent.clone().multiplyScalar(2.2) },
        },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [accent],
  );
  const rimGlow = useMemo(() => accent.clone().multiplyScalar(4), [accent]);
  useEffect(
    () => () => {
      vortex.dispose();
      motes.dispose();
      moteMaterial.dispose();
    },
    [vortex, motes, moteMaterial],
  );

  useFrame((state, delta) => {
    if (!visible.current || !disc.current || !dust.current) return;
    const portal = transient.portal;
    portal.energy = Math.min(portal.energy * Math.exp(-delta * 1.6) + (hovered.current ? delta * 0.6 : 0), 1.6);

    const t = state.clock.elapsedTime;
    const swirl = (disc.current.material as ShaderMaterial).uniforms;
    const specks = (dust.current.material as ShaderMaterial).uniforms;
    easing.damp(swirl.uEnergy, "value", portal.energy, 0.12, delta);
    const energy = swirl.uEnergy.value;
    swirl.uTime.value = t;
    specks.uTime.value = t;
    specks.uEnergy.value = energy;
    specks.uPixelRatio.value = gl.getPixelRatio();
    if (light.current) light.current.intensity = 6 + energy * 18;
    if (group.current) group.current.rotation.z += delta * (0.05 + energy * 0.4);
  });

  return (
    <group ref={group} position={position} scale={scale}>
      <mesh>
        <torusGeometry args={[2, 0.05, 24, 200]} />
        <meshStandardMaterial color="#111114" metalness={1} roughness={0.25} />
      </mesh>
      <mesh>
        <torusGeometry args={[1.94, 0.008, 8, 200]} />
        <meshBasicMaterial color={rimGlow} toneMapped={false} />
      </mesh>
      <mesh
        ref={disc}
        material={vortex}
        onPointerOver={() => {
          hovered.current = true;
          setCursor("hover");
        }}
        onPointerOut={() => {
          hovered.current = false;
          setCursor("default");
        }}
        onClick={() => {
          transient.portal.energy = 1.6;
          playSound("whoosh");
        }}
      >
        <circleGeometry args={[1.92, 128]} />
      </mesh>
      <points ref={dust} geometry={motes} material={moteMaterial} />
      <pointLight ref={light} position={[0, 0, 1.5]} color={PALETTE.accent} distance={9} decay={2} />
    </group>
  );
}
