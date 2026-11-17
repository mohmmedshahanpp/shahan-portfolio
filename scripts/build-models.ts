/**
 * Builds public/models/monolith.glb, the hero model.
 *
 * The geometry is generated procedurally, then shipped through the same
 * pipeline as a Blender export: PBR materials via glTF extensions
 * (transmission, volume, IOR, dispersion, emissive strength) and Draco
 * mesh compression.
 *
 *   bun run models
 *
 * To use your own model, export a .glb with the same node names
 * (Layer_0..Layer_3, Cap_Top, Cap_Bottom, Core, Base, Base_Ring, Halo)
 * and compress it with:
 *
 *   bunx @gltf-transform/cli draco input.glb public/models/monolith.glb
 */
import { fileURLToPath } from "node:url";
import { Document, NodeIO, type Material } from "@gltf-transform/core";
import {
  KHRDracoMeshCompression,
  KHRMaterialsClearcoat,
  KHRMaterialsDispersion,
  KHRMaterialsEmissiveStrength,
  KHRMaterialsIOR,
  KHRMaterialsTransmission,
  KHRMaterialsVolume,
} from "@gltf-transform/extensions";
import { draco } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import { CylinderGeometry, TorusGeometry, type BufferGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const OUTPUT = fileURLToPath(new URL("../public/models/monolith.glb", import.meta.url));

// Accent #ff5a1f in linear sRGB (glTF colors are linear).
const ACCENT_LINEAR: [number, number, number] = [1, 0.1022, 0.0137];

const LAYER = { w: 1.5, h: 0.7, d: 0.56, radius: 0.05 };
const LAYER_COUNT = 4;
const GAP = 0.035;
const CAP_H = 0.07;
const STACK_H = LAYER_COUNT * LAYER.h + (LAYER_COUNT - 1) * GAP;

const doc = new Document();
const buffer = doc.createBuffer();
const root = doc.createNode("Monolith");
doc.createScene("Scene").addChild(root);

// ── Materials ──────────────────────────────────────────────────────────────

const transmission = doc.createExtension(KHRMaterialsTransmission);
const volume = doc.createExtension(KHRMaterialsVolume);
const ior = doc.createExtension(KHRMaterialsIOR);
const dispersion = doc.createExtension(KHRMaterialsDispersion);
const clearcoat = doc.createExtension(KHRMaterialsClearcoat);
const emissiveStrength = doc.createExtension(KHRMaterialsEmissiveStrength);

/** Smoked glass: the emissive core glows through it. */
const glass = doc
  .createMaterial("Glass")
  .setBaseColorFactor([0.94, 0.95, 0.97, 1])
  .setMetallicFactor(0)
  .setRoughnessFactor(0.07)
  .setExtension("KHR_materials_transmission", transmission.createTransmission().setTransmissionFactor(1))
  .setExtension(
    "KHR_materials_volume",
    volume
      .createVolume()
      .setThicknessFactor(LAYER.d)
      .setAttenuationColor([0.32, 0.33, 0.36])
      .setAttenuationDistance(1),
  )
  .setExtension("KHR_materials_ior", ior.createIOR().setIOR(1.5))
  .setExtension("KHR_materials_dispersion", dispersion.createDispersion().setDispersion(1))
  .setExtension(
    "KHR_materials_clearcoat",
    clearcoat.createClearcoat().setClearcoatFactor(1).setClearcoatRoughnessFactor(0.04),
  );

/** Brushed gunmetal for the caps and halo. */
const metal = doc
  .createMaterial("Metal")
  .setBaseColorFactor([0.045, 0.045, 0.05, 1])
  .setMetallicFactor(1)
  .setRoughnessFactor(0.28);

/** Soft matte for the plinth. */
const matte = doc
  .createMaterial("Matte")
  .setBaseColorFactor([0.03, 0.03, 0.033, 1])
  .setMetallicFactor(0.1)
  .setRoughnessFactor(0.75);

const emissive = (name: string, strength: number) =>
  doc
    .createMaterial(name)
    .setBaseColorFactor([0, 0, 0, 1])
    .setEmissiveFactor(ACCENT_LINEAR)
    .setExtension("KHR_materials_emissive_strength", emissiveStrength.createEmissiveStrength().setEmissiveStrength(strength));

const core = emissive("Core", 6);
const accent = emissive("Accent", 2.5);

// ── Geometry ───────────────────────────────────────────────────────────────

function addMesh(name: string, geometry: BufferGeometry, material: Material, y = 0) {
  const accessor = (attribute: string, type: "VEC2" | "VEC3") =>
    doc
      .createAccessor()
      .setType(type)
      .setArray(new Float32Array(geometry.getAttribute(attribute).array))
      .setBuffer(buffer);

  const primitive = doc
    .createPrimitive()
    .setMaterial(material)
    .setAttribute("POSITION", accessor("position", "VEC3"))
    .setAttribute("NORMAL", accessor("normal", "VEC3"))
    .setAttribute("TEXCOORD_0", accessor("uv", "VEC2"));

  const index = geometry.getIndex();
  if (index) {
    const vertexCount = geometry.getAttribute("position").count;
    const indices = vertexCount > 65535 ? new Uint32Array(index.array) : new Uint16Array(index.array);
    primitive.setIndices(doc.createAccessor().setType("SCALAR").setArray(indices).setBuffer(buffer));
  }

  const node = doc
    .createNode(name)
    .setMesh(doc.createMesh(name).addPrimitive(primitive))
    .setTranslation([0, y, 0]);
  root.addChild(node);
  geometry.dispose();
}

for (let i = 0; i < LAYER_COUNT; i++) {
  const y = STACK_H / 2 - LAYER.h / 2 - i * (LAYER.h + GAP);
  addMesh(`Layer_${i}`, new RoundedBoxGeometry(LAYER.w, LAYER.h, LAYER.d, 4, LAYER.radius), glass, y);
}

const capY = STACK_H / 2 + GAP + CAP_H / 2;
addMesh("Cap_Top", new RoundedBoxGeometry(LAYER.w + 0.08, CAP_H, LAYER.d + 0.08, 2, 0.025), metal, capY);
addMesh("Cap_Bottom", new RoundedBoxGeometry(LAYER.w + 0.08, CAP_H, LAYER.d + 0.08, 2, 0.025), metal, -capY);

addMesh("Core", new CylinderGeometry(0.05, 0.05, STACK_H - 0.15, 32, 1), core);

const baseY = -2.05;
addMesh("Base", new CylinderGeometry(1.15, 1.25, 0.12, 96, 1), matte, baseY);
addMesh("Base_Ring", new TorusGeometry(1.155, 0.01, 12, 160).rotateX(-Math.PI / 2), accent, baseY + 0.062);
addMesh("Halo", new TorusGeometry(1.35, 0.012, 12, 200).rotateX(Math.PI / 2), metal);

// ── Compress & write ───────────────────────────────────────────────────────

await doc.transform(draco({ method: "edgebreaker" }));

const io = new NodeIO()
  .registerExtensions([
    KHRDracoMeshCompression,
    KHRMaterialsTransmission,
    KHRMaterialsVolume,
    KHRMaterialsIOR,
    KHRMaterialsDispersion,
    KHRMaterialsClearcoat,
    KHRMaterialsEmissiveStrength,
  ])
  .registerDependencies({
    "draco3d.encoder": await draco3d.createEncoderModule(),
    "draco3d.decoder": await draco3d.createDecoderModule(),
  });

await io.write(OUTPUT, doc);
console.log(`Wrote ${OUTPUT}`);
