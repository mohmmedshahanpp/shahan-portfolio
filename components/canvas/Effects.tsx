"use client";

import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useStore } from "@/store/useStore";

/**
 * Postprocessing for the high tier only. Emissives above 1.0 (the core,
 * rings, hot particles) bloom. The composer switches the renderer's own
 * tone mapping off, so AgX is reapplied here to match the low tier.
 */
export function Effects() {
  const quality = useStore((s) => s.quality);
  if (quality !== "high") return null;
  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur intensity={0.85} luminanceThreshold={1} luminanceSmoothing={0.2} radius={0.72} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <Vignette offset={0.28} darkness={0.7} />
    </EffectComposer>
  );
}
