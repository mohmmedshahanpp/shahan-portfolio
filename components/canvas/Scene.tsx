"use client";

import { CameraRig } from "./CameraRig";
import { Effects } from "./Effects";
import { Lighting } from "./Lighting";
import { Monolith } from "./Monolith";
import { ParticleField } from "./ParticleField";
import { PhysicsWorld } from "./PhysicsWorld";
import { Portal } from "./Portal";
import { ProjectShowcase } from "./ProjectShowcase";
import { Timeline } from "./Timeline";

/**
 * The whole world, top to bottom. Each station sits at its own Y (see
 * lib/world.ts) and culls itself when the camera is elsewhere.
 */
export function Scene() {
  return (
    <>
      <CameraRig />
      <Lighting />
      <ParticleField />
      <Monolith />
      <Timeline />
      <PhysicsWorld />
      <ProjectShowcase />
      <Portal />
      <Effects />
    </>
  );
}
