import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type { Object3D } from "three";

/**
 * Hides a station's whole subtree while the camera is far from it, on top of
 * three.js' per-object frustum culling. Hidden stations skip rendering
 * and (via the returned ref) their own per-frame work.
 */
export function useStationCulling(
  ref: RefObject<Object3D | null>,
  stationY: number,
  range = 11,
) {
  const visible = useRef(true);
  useFrame(({ camera }) => {
    visible.current = Math.abs(camera.position.y - stationY) < range;
    if (ref.current) ref.current.visible = visible.current;
  }, -2);
  return visible;
}
