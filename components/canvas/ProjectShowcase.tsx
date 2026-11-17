"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { easing } from "maath";
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  ShaderMaterial,
  type Group,
  type MeshBasicMaterial,
  type Object3D,
  type SpotLight,
} from "three";
import { Artifact, type Motion } from "./artifacts";
import { useStationCulling } from "./useStationCulling";
import { playSound } from "@/lib/audio";
import { projects, type Project } from "@/lib/content";
import { pad } from "@/lib/format";
import { ARTIFACT_LIFT, PALETTE, STATION, showcasePositions, type Vec3 } from "@/lib/world";
import { useStore } from "@/store/useStore";

const PEDESTAL_HEIGHT = 1.2;
/** Exhibits further than this from the camera (in x) are skipped entirely. */
const NEAR_RANGE = 14;

/** The exhibit in the spotlight: the open project, else the hovered card, else the centered one. */
function litIndex() {
  const { activeProject, hoveredProject, galleryIndex } = useStore.getState();
  return activeProject ?? hoveredProject ?? galleryIndex;
}

/** Hologram-style light rising from the pedestal ring. */
function createBeamMaterial(color: Color) {
  return new ShaderMaterial({
    uniforms: { uColor: { value: color }, uOpacity: { value: 0 } },
    vertexShader: /* glsl */ `
      varying float vHeight;
      varying float vFacing;
      void main() {
        vHeight = uv.y;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz)));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vHeight;
      varying float vFacing;
      void main() {
        float fade = pow(1.0 - vHeight, 2.2);
        float edge = pow(1.0 - vFacing, 1.5);
        gl_FragColor = vec4(uColor * fade * (0.15 + edge) * uOpacity, 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
}

function Exhibit({
  index,
  project,
  base,
  stationVisible,
}: {
  index: number;
  project: Project;
  base: Vec3;
  stationVisible: RefObject<boolean>;
}) {
  const openProject = useStore((s) => s.openProject);
  const hoverProject = useStore((s) => s.hoverProject);
  const setCursor = useStore((s) => s.setCursor);

  const color = useMemo(() => new Color(project.color), [project.color]);
  // Over 1.0 in linear space, so the bloom pass picks it up.
  const glow = useMemo(() => color.clone().multiplyScalar(2.5), [color]);
  const ringGlow = useMemo(() => color.clone(), [color]);
  const beamMaterial = useMemo(() => createBeamMaterial(color), [color]);
  useEffect(() => () => beamMaterial.dispose(), [beamMaterial]);

  const root = useRef<Group>(null);
  const artifact = useRef<Group>(null);
  const ring = useRef<MeshBasicMaterial>(null);
  const motion = useRef<Motion>({ spinX: 0, spinY: 0.35, pulse: 0, visible: true });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const hovered = useRef(false);

  useFrame(({ camera, clock }, delta) => {
    const m = motion.current;
    // The camera walks a long row, so only exhibits near it render and animate.
    const near = Math.abs(camera.position.x - base[0]) < NEAR_RANGE;
    m.visible = stationVisible.current && near;
    if (root.current) root.current.visible = near;
    const group = artifact.current;
    if (!group || !m.visible) return;
    const focused = useStore.getState().activeProject === index;
    const lit = litIndex() === index;

    if (!drag.current) {
      easing.damp(m, "spinY", 0.35, 1.2, delta);
      easing.damp(m, "spinX", 0, 1.2, delta);
      easing.damp(group.rotation, "x", 0, 1.5, delta);
    }
    group.rotation.y += m.spinY * delta;
    group.rotation.x += m.spinX * delta;
    m.pulse = Math.max(0, m.pulse - delta * 1.4);

    const bob = Math.sin(clock.elapsedTime * 0.9 + index) * 0.05;
    const scale = focused ? 1.12 : lit ? 1.05 : 1;
    easing.damp(group.position, "y", ARTIFACT_LIFT + (lit ? 0.12 : 0) + bob, 0.3, delta);
    easing.damp3(group.scale, scale + m.pulse * 0.15, 0.25, delta);
    easing.damp(beamMaterial.uniforms.uOpacity, "value", focused ? 1 : lit ? 0.7 : 0.18, 0.3, delta);
    if (ring.current) ring.current.color.copy(color).multiplyScalar(lit ? 5 : 1.4);
  });

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (useStore.getState().activeProject !== index) return;
    // Focused: drag to spin the artifact, release to let it coast.
    drag.current = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY };
    setCursor("grabbing");
    const listeners = new AbortController();
    window.addEventListener(
      "pointermove",
      (event) => {
        const state = drag.current;
        if (!state) return;
        motion.current.spinY = (event.clientX - state.x) * 0.6;
        motion.current.spinX = (event.clientY - state.y) * 0.6;
        state.x = event.clientX;
        state.y = event.clientY;
      },
      { signal: listeners.signal },
    );
    const end = () => {
      listeners.abort();
      drag.current = null;
      setCursor(hovered.current ? "drag" : "default");
    };
    window.addEventListener("pointerup", end, { signal: listeners.signal });
    window.addEventListener("pointercancel", end, { signal: listeners.signal });
  };

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (useStore.getState().activeProject === index) {
      // R3F reports how far the pointer travelled since pointerdown.
      if (e.delta > 6) return;
      motion.current.pulse = 1;
      motion.current.spinY += 9;
      playSound("pop");
      return;
    }
    openProject(index);
    playSound("whoosh");
  };

  return (
    <group ref={root} position={base}>
      <mesh position-y={PEDESTAL_HEIGHT / 2}>
        <cylinderGeometry args={[0.85, 0.95, PEDESTAL_HEIGHT, 64]} />
        <meshStandardMaterial color="#0d0d10" metalness={0.7} roughness={0.32} />
      </mesh>
      <mesh position-y={PEDESTAL_HEIGHT + 0.005} rotation-x={-Math.PI / 2}>
        <torusGeometry args={[0.82, 0.012, 12, 128]} />
        <meshBasicMaterial ref={ring} color={ringGlow} toneMapped={false} />
      </mesh>
      <mesh position-y={PEDESTAL_HEIGHT + 1.6} material={beamMaterial}>
        <cylinderGeometry args={[0.32, 0.82, 3.2, 48, 1, true]} />
      </mesh>
      <Text
        position={[0, PEDESTAL_HEIGHT * 0.55, 0.96]}
        font="/fonts/geist-mono-500.woff"
        fontSize={0.085}
        letterSpacing={0.16}
        lineHeight={1.5}
        maxWidth={1.7}
        textAlign="center"
        color={PALETTE.zinc400}
        anchorX="center"
        anchorY="middle"
      >
        {`${pad(index + 1)} / ${project.title.toUpperCase()}`}
      </Text>
      <group
        ref={artifact}
        position-y={ARTIFACT_LIFT}
        onPointerDown={onPointerDown}
        onClick={onClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          hovered.current = true;
          const { activeProject } = useStore.getState();
          if (activeProject === null) hoverProject(index, "scene");
          setCursor(activeProject === index ? "drag" : "view");
        }}
        onPointerOut={() => {
          hovered.current = false;
          const { activeProject, hoveredProject, hoverSource } = useStore.getState();
          if (activeProject === null && hoverSource === "scene" && hoveredProject === index) {
            hoverProject(null, "scene");
          }
          if (!drag.current) setCursor("default");
        }}
      >
        <Artifact kind={project.artifact} color={color} glow={glow} motion={motion} />
      </group>
    </group>
  );
}

/**
 * Work section: one pedestal per project in a long row. Scrolling walks the
 * camera along it (CameraRig); opening a card flies into that showcase.
 */
export function ProjectShowcase() {
  const group = useRef<Group>(null);
  const spot = useRef<SpotLight>(null);
  const spotTarget = useRef<Object3D>(null);
  const bases = useMemo(() => showcasePositions(projects.length), []);
  const visible = useStationCulling(group, STATION.work, 11);

  useEffect(() => {
    if (spot.current && spotTarget.current) spot.current.target = spotTarget.current;
  }, []);

  // A single key light glides to whichever exhibit is lit.
  useFrame((_, delta) => {
    if (!visible.current || !spot.current || !spotTarget.current) return;
    const [x, y, z] = bases[litIndex()];
    easing.damp3(spot.current.position, [x + 1.5, y + 6, z + 3.5], 0.35, delta);
    easing.damp3(spotTarget.current.position, [x, y + ARTIFACT_LIFT, z], 0.35, delta);
    easing.damp(spot.current, "intensity", 60, 0.3, delta);
  });

  return (
    <group ref={group}>
      {projects.map((project, i) => (
        <Exhibit key={project.id} index={i} project={project} base={bases[i]} stationVisible={visible} />
      ))}
      <spotLight ref={spot} angle={0.32} penumbra={0.8} intensity={0} distance={14} decay={2} color="#ffffff" />
      <object3D ref={spotTarget} />
    </group>
  );
}
