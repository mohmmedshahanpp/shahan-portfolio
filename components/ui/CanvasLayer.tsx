"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { catchError } from "next/error";
import { cn } from "@/lib/cn";
import { useStore } from "@/store/useStore";

// three.js and friends stay out of the initial bundle and never run on the server.
const WebGLCanvas = dynamic(() => import("@/components/canvas/Canvas"), { ssr: false });

/** Static backdrop if WebGL is unavailable or the scene crashes. */
function StaticBackdrop() {
  const setReady = useStore((s) => s.setReady);
  useEffect(() => setReady(), [setReady]);
  return (
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_35%,rgb(255_90_31/0.12),transparent_55%)]" />
  );
}

const SceneBoundary = catchError(() => <StaticBackdrop />);

/**
 * Fixed full-screen WebGL layer behind the DOM. Page sections are
 * pointer-events-none except their interactive parts, so empty areas fall
 * through to the scene. While a project is focused the layer also claims
 * touch gestures, so phones can spin the artifact instead of scrolling.
 */
export function CanvasLayer() {
  const focused = useStore((s) => s.activeProject !== null);
  return (
    <div aria-hidden className={cn("fixed inset-0 z-0", focused && "touch-none")}>
      <SceneBoundary>
        <WebGLCanvas />
      </SceneBoundary>
    </div>
  );
}
