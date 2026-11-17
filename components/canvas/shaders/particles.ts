/**
 * Instanced "node" field. Everything animates on the GPU: drift, spin,
 * scroll-velocity stretch and repulsion from the pointer ray, so thousands
 * of instances cost one draw call per chunk and zero per-frame CPU work.
 */

export const particleVertex = /* glsl */ `
  attribute float aSeed;

  uniform float uTime;
  uniform vec3 uRayOrigin;
  uniform vec3 uRayDir;
  uniform float uRadius;
  uniform float uStrength;
  uniform float uStretch;

  varying vec3 vNormal;
  varying float vHeat;
  varying float vDepth;

  mat3 rotateAxis(vec3 axis, float angle) {
    axis = normalize(axis);
    float s = sin(angle);
    float c = cos(angle);
    float oc = 1.0 - c;
    return mat3(
      oc * axis.x * axis.x + c,          oc * axis.x * axis.y + axis.z * s, oc * axis.z * axis.x - axis.y * s,
      oc * axis.x * axis.y - axis.z * s, oc * axis.y * axis.y + c,          oc * axis.y * axis.z + axis.x * s,
      oc * axis.z * axis.x + axis.y * s, oc * axis.y * axis.z - axis.x * s, oc * axis.z * axis.z + c
    );
  }

  void main() {
    // Base transform lives in instanceMatrix (translation + uniform scale),
    // which also gives three.js correct per-chunk bounding spheres for culling.
    vec3 base = instanceMatrix[3].xyz;
    float scale = length(instanceMatrix[0].xyz);

    float t = uTime * (0.3 + aSeed * 0.35);
    vec3 p = base + vec3(
      sin(t + aSeed * 40.0) * 0.35,
      cos(t * 0.8 + aSeed * 17.0) * 0.3,
      sin(t * 0.6 + aSeed * 9.0) * 0.25
    );

    // Custom raycast: distance from this node to the pointer ray.
    vec3 toPoint = p - uRayOrigin;
    vec3 closest = uRayOrigin + uRayDir * max(dot(toPoint, uRayDir), 0.0);
    vec3 away = p - closest;
    float dist = length(away);
    float heat = 1.0 - smoothstep(0.0, uRadius, dist);
    heat *= heat * uStrength;
    p += away / max(dist, 1e-4) * heat * 1.25;
    vHeat = heat;

    vec3 axis = vec3(sin(aSeed * 91.0), cos(aSeed * 47.0), sin(aSeed * 13.0) + 0.01);
    mat3 spin = rotateAxis(axis, uTime * (0.2 + aSeed * 0.8) + heat * 5.0);
    vec3 local = spin * position * scale * (1.0 + heat * 1.8);
    local.y *= 1.0 + uStretch;

    vec4 mvPosition = modelViewMatrix * vec4(p + local, 1.0);
    vNormal = normalize(normalMatrix * (spin * normal));
    vDepth = -mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const particleFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uHot;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;

  varying vec3 vNormal;
  varying float vHeat;
  varying float vDepth;

  void main() {
    vec3 n = normalize(vNormal);
    float key = max(dot(n, normalize(vec3(0.35, 0.8, 0.5))), 0.0);
    float rim = pow(1.0 - abs(n.z), 2.0);

    vec3 color = uColor * (0.35 + key * 0.9) + rim * 0.05;
    // Nodes near the cursor heat up into HDR accent, which the bloom picks up.
    color = mix(color, uHot, clamp(vHeat * 1.4, 0.0, 1.0));
    color = mix(color, uFogColor, smoothstep(uFogNear, uFogFar, vDepth));

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
