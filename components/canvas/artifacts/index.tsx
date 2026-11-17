"use client";

import type { ReactNode } from "react";
import { AnomalyArtifact } from "./Anomaly";
import { BarsArtifact } from "./Bars";
import { BricksArtifact } from "./Bricks";
import { ChecklistArtifact } from "./Checklist";
import { CylindersArtifact } from "./Cylinders";
import { GimbalArtifact } from "./Gimbal";
import { GlobeArtifact } from "./Globe";
import { KnotArtifact } from "./Knot";
import { PagesArtifact } from "./Pages";
import { PrinterArtifact } from "./Printer";
import { ScreensArtifact } from "./Screens";
import type { ArtifactProps } from "./types";
import type { ArtifactKind } from "@/lib/content";

export type { Motion } from "./types";

/** The procedural sculpture for a project, picked by `project.artifact`. */
export function Artifact({ kind, color, glow, motion }: ArtifactProps & { kind: ArtifactKind }) {
  const props = { color, glow, motion };
  const artifacts: Record<ArtifactKind, ReactNode> = {
    gimbal: <GimbalArtifact color={color} motion={motion} />,
    anomaly: <AnomalyArtifact {...props} />,
    bars: <BarsArtifact {...props} />,
    cylinders: <CylindersArtifact {...props} />,
    screens: <ScreensArtifact {...props} />,
    pages: <PagesArtifact {...props} />,
    bricks: <BricksArtifact {...props} />,
    printer: <PrinterArtifact {...props} />,
    checklist: <ChecklistArtifact {...props} />,
    globe: <GlobeArtifact glow={glow} />,
    knot: <KnotArtifact glow={glow} />,
  };
  return artifacts[kind];
}
