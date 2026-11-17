"use client";

import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { easing } from "maath";
import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  Matrix4,
  MeshPhysicalMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector3,
  type Group,
  type InstancedMesh,
  type Mesh,
  type MeshBasicMaterial,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { datedEducation, FIRST_YEAR, NOW, RAIL, revealAt, roleSpan, yearToX } from "./timelineLayout";
import { useStationCulling } from "./useStationCulling";
import { playSound } from "@/lib/audio";
import { experience, sections, type Role } from "@/lib/content";
import { formatSpan } from "@/lib/format";
import { PALETTE, STATION, TIMELINE, isPortrait, monthToYear, smoothstep } from "@/lib/world";
import { transient, useStore } from "@/store/useStore";

const SANS = "/fonts/geist-sans-600.woff";
const MONO = "/fonts/geist-mono-500.woff";
const SLAB = { work: { h: 0.5, d: 0.3 }, study: { h: 0.34, d: 0.22 } } as const;
/** Breathing room between spans that meet end to end. */
const GAP = 0.06;
const STUDY_CHAPTER = experience.length;
/** The scroll stage that brings the camera to this station. */
const ARRIVAL = sections.findIndex(({ id }) => id === "experience") - 1;
const LAST_YEAR = Math.floor(NOW);

type Visible = RefObject<boolean>;
type TroikaText = Mesh & { fillOpacity: number; color: string };

/**
 * The timeline draws itself left to right as the Experience section arrives,
 * so the present is the last thing to light up.
 */
function drawHead() {
  const p = smoothstep(0.2, 0.95, transient.stages[ARRIVAL].p);
  return RAIL.start + p * (RAIL.end - RAIL.start + 1.5);
}

const railVertex = /* glsl */ `
  varying float vX;
  varying float vY;
  void main() {
    vX = position.x;
    vY = uv.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const railFragment = /* glsl */ `
  uniform float uTime;
  uniform float uHead;
  uniform float uStart;
  uniform float uNow;
  uniform float uEnd;
  uniform vec3 uColor;
  uniform vec3 uAccent;
  varying float vX;
  varying float vY;

  void main() {
    if (vX > uHead) discard;
    float past = smoothstep(uStart, uNow, vX);
    float future = step(uNow, vX);
    // Solid up to today, then a dashed stretch that fades into what's next.
    float dash = step(0.45, fract(vX * 3.2)) * (1.0 - smoothstep(uNow, uEnd, vX));
    float body = mix(0.3 + 0.7 * past * past, dash * 0.5, future);
    // Two pulses forever travelling from the first year to today.
    float lane = uNow - uStart;
    float travel = fract(uTime * 0.07);
    float p1 = exp(-pow((vX - (uStart + travel * lane)) * 1.8, 2.0));
    float p2 = exp(-pow((vX - (uStart + fract(travel + 0.5) * lane)) * 1.8, 2.0));
    float pulse = (p1 + p2) * (1.0 - future);
    // Bright drawing head while the rail is still being drawn.
    float head = exp(-pow((uHead - vX) * 5.0, 2.0)) * step(uHead, uEnd);
    float profile = 1.0 - abs(vY * 2.0 - 1.0);
    vec3 color = mix(uColor, uAccent, past * past) * body + uAccent * (pulse * 1.2 + head * 2.5);
    gl_FragColor = vec4(color * profile, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function Rail({ visible }: { visible: Visible }) {
  const mesh = useRef<Mesh>(null);
  const geometry = useMemo(
    () => new PlaneGeometry(RAIL.end - RAIL.start, 0.045).translate((RAIL.start + RAIL.end) / 2, 0, 0),
    [],
  );
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: railVertex,
        fragmentShader: railFragment,
        uniforms: {
          uTime: { value: 0 },
          uHead: { value: RAIL.start },
          uStart: { value: RAIL.start + 0.5 },
          uNow: { value: RAIL.now },
          uEnd: { value: RAIL.end },
          uColor: { value: new Color(PALETTE.zinc600) },
          uAccent: { value: new Color(PALETTE.accent).multiplyScalar(1.6) },
        },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(({ clock }) => {
    if (!visible.current || !mesh.current) return;
    const uniforms = (mesh.current.material as ShaderMaterial).uniforms;
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uHead.value = drawHead();
  });

  return <mesh ref={mesh} geometry={geometry} material={material} />;
}

const tickMatrix = new Matrix4();
const tickPosition = new Vector3();
const tickScale = new Vector3();
const noRotation = new Quaternion();

/** A tick and label per year, revealed as the drawing head passes. */
function YearMarks({ visible, labelScale }: { visible: Visible; labelScale: number }) {
  const ticks = useRef<InstancedMesh>(null);
  const labels = useRef<(TroikaText | null)[]>([]);
  const nowLabel = useRef<TroikaText>(null);
  const years = useMemo(
    () => Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i),
    [],
  );

  useFrame(() => {
    if (!visible.current) return;
    const head = drawHead();
    years.forEach((year, i) => {
      const x = yearToX(year);
      const shown = revealAt(head, x, 0.5);
      ticks.current?.setMatrixAt(
        i,
        tickMatrix.compose(tickPosition.set(x, 0, 0), noRotation, tickScale.set(1, Math.max(shown, 0.001), 1)),
      );
      const label = labels.current[i];
      if (label) label.fillOpacity = shown;
    });
    if (ticks.current) ticks.current.instanceMatrix.needsUpdate = true;
    if (nowLabel.current) nowLabel.current.fillOpacity = revealAt(head, RAIL.now, 0.5);
  });

  return (
    <>
      {/* Ticks rescale every frame, so skip culling against a stale bounding sphere. */}
      <instancedMesh ref={ticks} args={[undefined, undefined, years.length]} frustumCulled={false}>
        <boxGeometry args={[0.008, 0.16, 0.008]} />
        <meshBasicMaterial color={PALETTE.zinc600} />
      </instancedMesh>
      {years.map((year, i) => (
        <Text
          key={year}
          ref={(text: TroikaText) => {
            labels.current[i] = text;
          }}
          position={[yearToX(year), -0.2, 0]}
          font={MONO}
          fontSize={0.085 * labelScale}
          letterSpacing={0.08}
          color={year === LAST_YEAR ? PALETTE.zinc300 : PALETTE.zinc500}
          anchorX="center"
          anchorY="top"
          fillOpacity={0}
        >
          {String(year)}
        </Text>
      ))}
      <Text
        ref={nowLabel}
        position={[RAIL.now, -0.2, 0]}
        font={MONO}
        fontSize={0.075 * labelScale}
        letterSpacing={0.16}
        color={PALETTE.accent}
        anchorX="center"
        anchorY="top"
        fillOpacity={0}
      >
        NOW
      </Text>
    </>
  );
}

type SpanProps = {
  visible: Visible;
  chapter: number;
  lane: keyof typeof SLAB;
  start: number;
  end: number;
  title: string;
  meta: string;
  labelScale: number;
  /** The open-ended current role pulses. */
  current?: boolean;
  /** Markers that ride along with the span, positioned in world x. */
  children?: ReactNode;
};

/**
 * One stretch of time: a satin slab whose length is its duration. It grows
 * from its start date as the timeline draws, lifts and glows while its
 * chapter is active, and scrolls the page to that chapter when clicked.
 */
function TimeSpan({ visible, chapter, lane, start, end, title, meta, labelScale, current, children }: SpanProps) {
  const requestChapter = useStore((s) => s.requestChapter);
  const setCursor = useStore((s) => s.setCursor);
  const { h, d } = SLAB[lane];
  const x0 = yearToX(start) + GAP / 2;
  const length = Math.max((end - start) * TIMELINE.unit - GAP, 0.08);
  const restY = lane === "work" ? TIMELINE.workY : TIMELINE.studyY;
  const above = lane === "work";

  const geometry = useMemo(
    () => new RoundedBoxGeometry(length, h, d, 4, Math.min(0.06, h / 3)).translate(length / 2, 0, 0),
    [length, h, d],
  );
  const edgeGeometry = useMemo(() => new BoxGeometry(length, 0.014, 0.014).translate(length / 2, 0, 0), [length]);
  const material = useMemo(
    () =>
      new MeshPhysicalMaterial({
        color: above ? "#141417" : "#1c1c20",
        roughness: 0.4,
        metalness: 0.25,
        clearcoat: 1,
        clearcoatRoughness: 0.15,
        // Sheen reads as a soft rim light on the edges; it warms to the accent when active.
        sheen: 1,
        sheenRoughness: 0.35,
        sheenColor: new Color(PALETTE.zinc500),
        emissive: new Color(PALETTE.accent),
        emissiveIntensity: 0,
      }),
    [above],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      edgeGeometry.dispose();
    },
    [geometry, edgeGeometry],
  );
  useEffect(() => () => material.dispose(), [material]);

  const accent = useMemo(() => new Color(PALETTE.accent), []);
  const rim = useMemo(() => new Color(PALETTE.zinc500), []);
  const idleEdge = useMemo(() => new Color(above ? PALETTE.zinc600 : PALETTE.zinc700), [above]);
  const idleBody = useMemo(() => new Color(above ? "#141417" : "#1c1c20"), [above]);
  // Active spans warm up like an ember instead of turning flat orange.
  const warmBody = useMemo(() => new Color("#2a1810"), []);

  const group = useRef<Group>(null);
  const body = useRef<Group>(null);
  const slab = useRef<Mesh>(null);
  const edge = useRef<MeshBasicMaterial>(null);
  const titleText = useRef<TroikaText>(null);
  const metaText = useRef<TroikaText>(null);
  const hovered = useRef(false);

  useFrame(({ clock }, delta) => {
    if (!visible.current || !group.current) return;
    const grow = Math.min(Math.max((drawHead() - x0) / Math.max(length, 0.6), 0), 1);
    if (body.current) body.current.scale.x = Math.max(grow, 0.0001);

    const active = useStore.getState().activeChapter === chapter;
    const lit = active || hovered.current;
    easing.damp(group.current.position, "y", restY + (active ? 0.08 : 0), 0.25, delta);

    const surface = slab.current?.material as MeshPhysicalMaterial | undefined;
    if (surface) {
      easing.damp(surface, "emissiveIntensity", active ? 0.06 : hovered.current ? 0.03 : 0, 0.25, delta);
      easing.dampC(surface.color, active ? warmBody : idleBody, 0.3, delta);
      easing.dampC(surface.sheenColor, lit ? accent : rim, 0.3, delta);
    }
    if (edge.current) {
      const beat = current ? 0.65 + 0.35 * Math.sin(clock.elapsedTime * 3) : 1;
      edge.current.color.copy(lit ? accent : idleEdge).multiplyScalar(lit ? 3.2 * beat : 1);
    }

    // Quiet labels elsewhere on the rail keep the copy column uncluttered.
    const alpha = smoothstep(0.3, 0.8, grow) * (active ? 1 : 0.45);
    if (titleText.current) {
      titleText.current.fillOpacity = alpha;
      titleText.current.color = active ? PALETTE.zinc100 : PALETTE.zinc300;
    }
    if (metaText.current) metaText.current.fillOpacity = alpha * 0.9;
  });

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hovered.current = true;
    setCursor("hover");
  };
  const onOut = () => {
    hovered.current = false;
    setCursor("default");
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    requestChapter(chapter);
    playSound("tick");
  };

  const titleSize = (above ? 0.15 : 0.11) * labelScale;
  // The small mono line needs an extra boost to stay legible from the phone camera.
  const metaSize = (above ? 0.056 : 0.05) * labelScale * (labelScale > 1 ? 1.4 : 1);
  const labelX = x0 + 0.04;

  return (
    <group ref={group} position-y={restY} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
      <group ref={body} position-x={x0} scale-x={0.0001}>
        <mesh ref={slab} geometry={geometry} material={material} />
        <mesh geometry={edgeGeometry} position={[0, -h / 2 + 0.02, d / 2]}>
          <meshBasicMaterial ref={edge} color={idleEdge} toneMapped={false} />
        </mesh>
      </group>
      <Text
        ref={titleText}
        position={[labelX, above ? h / 2 + 0.1 + metaSize * 1.9 : -h / 2 - 0.1, 0]}
        font={SANS}
        fontSize={titleSize}
        letterSpacing={-0.02}
        color={PALETTE.zinc300}
        anchorX="left"
        anchorY={above ? "bottom" : "top"}
        fillOpacity={0}
      >
        {title}
      </Text>
      <Text
        ref={metaText}
        position={[labelX, above ? h / 2 + 0.1 : -h / 2 - 0.12 - titleSize * 1.3, 0]}
        font={MONO}
        fontSize={metaSize}
        letterSpacing={0.12}
        color={PALETTE.zinc500}
        anchorX="left"
        anchorY={above ? "bottom" : "top"}
        fillOpacity={0}
      >
        {meta.toUpperCase()}
      </Text>
      {children}
    </group>
  );
}

/** A gem set into the slab where an honor was earned. */
function HonorGem({
  visible,
  x,
  chapter,
  label,
  labelScale,
}: {
  visible: Visible;
  x: number;
  chapter: number;
  label: string;
  labelScale: number;
}) {
  const gem = useRef<Mesh>(null);
  const ring = useRef<Mesh>(null);
  const text = useRef<TroikaText>(null);
  const glow = useMemo(() => new Color(PALETTE.amber).multiplyScalar(3), []);

  useFrame(({ clock }, delta) => {
    if (!visible.current) return;
    const shown = revealAt(drawHead(), x, 0.6);
    const t = clock.elapsedTime;
    if (gem.current) {
      gem.current.rotation.y = t * 1.2;
      gem.current.scale.setScalar(Math.max(shown, 0.001) * (1 + 0.12 * Math.sin(t * 3)));
    }
    if (ring.current) {
      ring.current.rotation.set(Math.sin(t * 0.8) * 0.6, t * 0.9, 0);
      ring.current.scale.setScalar(Math.max(shown, 0.001));
    }
    if (text.current) {
      const active = useStore.getState().activeChapter === chapter;
      easing.damp(text.current, "fillOpacity", active ? shown : 0, 0.25, delta);
    }
  });

  return (
    <group position={[x, 0, SLAB.work.d / 2 + 0.07]}>
      <mesh ref={gem}>
        <octahedronGeometry args={[0.065, 0]} />
        <meshBasicMaterial color={glow} toneMapped={false} />
      </mesh>
      <mesh ref={ring}>
        <torusGeometry args={[0.12, 0.005, 8, 64]} />
        <meshBasicMaterial color={glow} toneMapped={false} />
      </mesh>
      <Text
        ref={text}
        position={[0.2, 0, 0]}
        font={MONO}
        fontSize={0.045 * labelScale}
        letterSpacing={0.14}
        color={PALETTE.amber}
        anchorX="left"
        anchorY="middle"
        fillOpacity={0}
      >
        {label.toUpperCase()}
      </Text>
    </group>
  );
}

/** Today: a pulsing beacon at the open end of the current role. */
function NowMarker({ visible }: { visible: Visible }) {
  const dot = useRef<Mesh>(null);
  const ring = useRef<Mesh>(null);
  const beam = useRef<Mesh>(null);
  const glow = useMemo(() => new Color(PALETTE.accent).multiplyScalar(4), []);
  const beamHeight = TIMELINE.workY + SLAB.work.h / 2;

  useFrame(({ clock }) => {
    if (!visible.current) return;
    const shown = revealAt(drawHead(), RAIL.now, 0.6);
    const t = clock.elapsedTime;
    const ping = (t % 1.8) / 1.8;
    if (dot.current) dot.current.scale.setScalar(Math.max(shown, 0.001) * (1 + 0.15 * Math.sin(t * 4)));
    if (ring.current) {
      ring.current.scale.setScalar(Math.max((0.5 + ping * 2.4) * shown, 0.001));
      (ring.current.material as MeshBasicMaterial).opacity = (1 - ping) * 0.8 * shown;
    }
    if (beam.current) beam.current.scale.y = Math.max(shown, 0.001);
  });

  return (
    <group position-x={RAIL.now}>
      <mesh ref={dot}>
        <sphereGeometry args={[0.05, 24, 24]} />
        <meshBasicMaterial color={glow} toneMapped={false} />
      </mesh>
      <mesh ref={ring}>
        <ringGeometry args={[0.07, 0.085, 48]} />
        <meshBasicMaterial color={glow} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={beam}>
        <mesh position-y={beamHeight / 2}>
          <boxGeometry args={[0.006, beamHeight, 0.006]} />
          <meshBasicMaterial color={glow} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function RoleSpan({
  role,
  chapter,
  visible,
  labelScale,
}: {
  role: Role;
  chapter: number;
  visible: Visible;
  labelScale: number;
}) {
  const { start, end } = roleSpan(role);
  return (
    <TimeSpan
      visible={visible}
      chapter={chapter}
      lane="work"
      start={start}
      end={end}
      title={role.company}
      meta={`${role.title} · ${formatSpan(role.start, role.end)}`}
      labelScale={labelScale}
      current={!role.end}
    >
      {role.honors?.map((honor) => (
        <HonorGem
          key={honor.title}
          visible={visible}
          // Mid-month of the honor.
          x={yearToX(monthToYear(honor.date) + 0.5 / 12)}
          chapter={chapter}
          label={honor.title}
          labelScale={labelScale}
        />
      ))}
    </TimeSpan>
  );
}

/**
 * Experience section: the career as a rail through time. Roles ride above it,
 * studies below, each as long as it lasted. The camera travels it chapter by
 * chapter (CameraRig), and today pulses at the end.
 */
export function Timeline() {
  const group = useRef<Group>(null);
  const visible = useStationCulling(group, STATION.experience, 10);
  const size = useThree((s) => s.size);
  // Phones see the rail from further back, so labels grow to stay legible.
  const labelScale = isPortrait(size.width / size.height) ? 1.45 : 1;

  return (
    <group ref={group} position={[0, STATION.experience, 0]}>
      <Rail visible={visible} />
      <YearMarks visible={visible} labelScale={labelScale} />
      {experience.map((role, i) => (
        <RoleSpan key={role.id} role={role} chapter={i} visible={visible} labelScale={labelScale} />
      ))}
      {datedEducation.map((study) => (
        <TimeSpan
          key={study.qualification}
          visible={visible}
          chapter={STUDY_CHAPTER}
          lane="study"
          start={study.start}
          end={study.end}
          title={study.qualification}
          meta={`${study.school} · ${study.start}–${study.end}`}
          labelScale={labelScale}
        />
      ))}
      <NowMarker visible={visible} />
    </group>
  );
}
