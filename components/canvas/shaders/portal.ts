/** Contact portal: a log-spiral fbm vortex plus motes spiralling into it. */

export const vortexVertex = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const vortexFragment = /* glsl */ `
  uniform float uTime;
  uniform float uEnergy;
  uniform vec3 uColor;
  uniform vec3 uDeep;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 5; i++) {
      value += amplitude * noise(p);
      p *= 2.03;
      amplitude *= 0.5;
    }
    return value;
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    // Twist grows toward the center, so the arms read as a spiral.
    float twist = angle + 2.6 / (r + 0.25) - uTime * (0.35 + uEnergy * 1.6);
    vec2 q = vec2(cos(twist), sin(twist)) * (1.4 + r);
    float n = fbm(q * 1.6 + fbm(q * 2.4 - uTime * 0.2));

    float arms = smoothstep(0.42, 0.85, n);
    float core = exp(-r * r * 9.0);
    float rim = smoothstep(0.7, 0.98, r);

    vec3 color = uDeep * (1.0 - r);
    color += uColor * arms * (0.45 + uEnergy) * (1.25 - r);
    color += uColor * core * (1.4 + uEnergy * 4.0);
    color += uColor * rim * 0.35;
    color *= 1.0 - smoothstep(0.96, 1.0, r);

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const motesVertex = /* glsl */ `
  attribute float aAngle;
  attribute float aRadius;
  attribute float aSpeed;
  attribute float aSeed;

  uniform float uTime;
  uniform float uEnergy;
  uniform float uPixelRatio;

  varying float vAlpha;

  void main() {
    float life = fract(aSeed + uTime * aSpeed * (1.0 + uEnergy * 2.5));
    float radius = mix(aRadius, 0.12, pow(life, 1.6));
    float angle = aAngle + life * 5.0;
    vec3 p = vec3(cos(angle) * radius, sin(angle) * radius, mix(0.9, -0.5, life));

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = (16.0 + uEnergy * 14.0) * uPixelRatio * (1.0 - life * 0.6) / -mvPosition.z;
    vAlpha = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.85, 1.0, life));
  }
`;

export const motesFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float glow = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor * glow * vAlpha, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
