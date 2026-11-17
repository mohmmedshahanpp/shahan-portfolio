"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { easing } from "maath";
import gsap from "gsap";
import { Vector3 } from "three";
import { CHAPTER_FOCUS } from "./timelineLayout";
import { projects, sections } from "@/lib/content";
import {
  TRANSITION_ARCS,
  easeInOutCubic,
  galleryX,
  sectionPoses,
  showcaseFocusPose,
  showcasePositions,
  timelinePose,
} from "@/lib/world";
import { transient, useStore } from "@/store/useStore";

const EXPERIENCE_INDEX = sections.findIndex(({ id }) => id === "experience");
const WORK_INDEX = sections.findIndex(({ id }) => id === "work");
const position = new Vector3();
const target = new Vector3();
const scratch = new Vector3();

/**
 * Scroll-driven camera. Each frame it composes:
 *   1. the scroll pose, blended between consecutive section poses using the
 *      ScrollTrigger progress written by ScrollDirector (the Experience pose
 *      follows the active chapter, the Work pose walks the gallery),
 *   2. the focused project's close-up, blended in by a GSAP tween,
 *   3. the intro fly-in and a little pointer parallax,
 * then eases the real camera toward that pose with frame-rate independent damping.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const aspect = size.width / size.height;

  const poses = useMemo(() => sectionPoses(aspect), [aspect]);
  const chapterPoses = useMemo(
    () => CHAPTER_FOCUS.map(({ x, wide }) => timelinePose(aspect, x, wide)),
    [aspect],
  );
  const focusPoses = useMemo(
    () => showcasePositions(projects.length).map((base) => showcaseFocusPose(aspect, base)),
    [aspect],
  );

  const lookAt = useRef(new Vector3());
  const initialized = useRef(false);
  const reducedMotion = useRef(false);

  useEffect(() => {
    reducedMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const unsubscribeFocus = useStore.subscribe(
      (s) => s.activeProject,
      (index) => {
        if (index !== null) transient.focus.index = index;
        gsap.to(transient.focus, {
          blend: index === null ? 0 : 1,
          duration: reducedMotion.current ? 0 : 1.6,
          ease: "power3.inOut",
          overwrite: true,
        });
      },
    );

    const unsubscribeReady = useStore.subscribe(
      (s) => s.ready,
      (ready) => {
        if (!ready) return;
        gsap.to(transient.intro, {
          t: 0,
          duration: reducedMotion.current ? 0 : 2.8,
          delay: 0.2,
          ease: "expo.out",
        });
      },
      { fireImmediately: true },
    );

    return () => {
      unsubscribeFocus();
      unsubscribeReady();
    };
  }, []);

  useFrame((_, delta) => {
    const { activeChapter } = useStore.getState();
    const walk = galleryX(transient.gallery.position, projects.length);

    // 1. Scroll pose. Stages are sequential, so lerping them in order yields a
    //    piecewise blend between neighbouring sections.
    position.set(...poses[0].position);
    target.set(...poses[0].target);
    transient.stages.forEach(({ p }, i) => {
      if (p <= 0) return;
      const t = easeInOutCubic(p);
      const section = i + 1;
      const next = section === EXPERIENCE_INDEX ? chapterPoses[activeChapter] : poses[section];
      const shift = section === WORK_INDEX ? walk : 0;
      position.lerp(scratch.set(...next.position).setX(next.position[0] + shift), t);
      target.lerp(scratch.set(...next.target).setX(next.target[0] + shift), t);
      const swing = Math.sin(Math.PI * t);
      const [ax, ay, az] = TRANSITION_ARCS[i];
      position.x += ax * swing;
      position.y += ay * swing;
      position.z += az * swing;
    });

    // 2. Project close-up.
    const focus = transient.focus.blend;
    if (focus > 0) {
      const pose = focusPoses[transient.focus.index];
      position.lerp(scratch.set(...pose.position), focus);
      target.lerp(scratch.set(...pose.target), focus);
    }

    // 3. Intro fly-in and pointer parallax (calmer while focused).
    position.addScaledVector(scratch.set(0, 2.6, 10), transient.intro.t);
    if (!reducedMotion.current) {
      const parallax = 1 - focus * 0.7;
      position.x += transient.pointer.x * 0.4 * parallax;
      position.y += transient.pointer.y * 0.22 * parallax;
    }

    if (!initialized.current) {
      camera.position.copy(position);
      lookAt.current.copy(target);
      initialized.current = true;
    } else {
      easing.damp3(camera.position, position, 0.3, delta);
      easing.damp3(lookAt.current, target, 0.3, delta);
    }
    camera.lookAt(lookAt.current);
  }, -1);

  return null;
}
