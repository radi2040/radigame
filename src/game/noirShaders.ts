import * as THREE from 'three';

/**
 * BLACK VEIL — Filmic Silver-Halide Monochrome Grade Shader
 * Inspired by high-contrast chiaroscuro animated noir:
 * - Deep near-black ink shadows with lifted architectural highlights
 * - Subtle optical halation & radial vignette
 * - Animated fine silver-halide film grain
 * - Dynamic Forensic Focus shift (ink-contrast + crisp silver edge clarity)
 */
export const BlackVeilGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uFocus: { value: 0 },
    uGrain: { value: 1 },
    uContrast: { value: 1.10 },
    uVignette: { value: 0.36 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uFocus;
    uniform float uGrain;
    uniform float uContrast;
    uniform float uVignette;
    varying vec2 vUv;

    float hash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 uv = vUv;
      vec2 centered = uv - 0.5;
      float r2 = dot(centered, centered);

      // Input arrives already ACES-tonemapped and sRGB-encoded from OutputPass
      vec3 baseCol = clamp(texture2D(tDiffuse, uv).rgb, 0.0, 1.0);
      float lum = clamp(dot(baseCol, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);

      // Crisp monochrome chiaroscuro curve with soft highlight knee (prevents blinding blowouts)
      float c = mix(uContrast, 1.32, uFocus);
      float graded = clamp((lum - 0.48) * c + 0.48, 0.0, 1.0);
      float safeGraded = max(graded, 0.0001);
      graded = pow(safeGraded, 1.04);
      float over = max(0.0, graded - 0.72);
      graded = clamp(graded - over * 0.36, 0.0, 0.96);

      // Cool obsidian shadow tint vs crisp platinum highlight
      vec3 shadowTint = mix(vec3(0.95, 0.97, 1.02), vec3(0.90, 0.94, 1.04), uFocus);
      vec3 highlightTint = vec3(1.01, 1.00, 0.98);
      vec3 col = mix(shadowTint, highlightTint, graded) * graded;

      // Crisp edge enhancement during Forensic Focus
      if (uFocus > 0.01) {
        vec2 texel = vec2(0.0012, 0.0020);
        float lL = dot(clamp(texture2D(tDiffuse, uv - vec2(texel.x, 0.0)).rgb, 0.0, 1.0), vec3(0.299, 0.587, 0.114));
        float lR = dot(clamp(texture2D(tDiffuse, uv + vec2(texel.x, 0.0)).rgb, 0.0, 1.0), vec3(0.299, 0.587, 0.114));
        float lU = dot(clamp(texture2D(tDiffuse, uv + vec2(0.0, texel.y)).rgb, 0.0, 1.0), vec3(0.299, 0.587, 0.114));
        float lD = dot(clamp(texture2D(tDiffuse, uv - vec2(0.0, texel.y)).rgb, 0.0, 1.0), vec3(0.299, 0.587, 0.114));
        float edge = clamp((abs(lR - lL) + abs(lU - lD)) * 3.0, 0.0, 1.0);
        col += vec3(edge * 0.30 * uFocus);
      }

      // Film vignette (tightens gently under focus)
      float vig = 1.0 - r2 * mix(uVignette * 1.9, uVignette * 2.8, uFocus);
      col *= clamp(vig, 0.28, 1.0);

      // Animated fine silver grain
      if (uGrain > 0.5) {
        float g = (hash(uv * vec2(1280.0, 720.0) + fract(uTime * 13.37)) - 0.5) * 0.036;
        col += g;
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

/**
 * Injects animated concentric rain ripples and wet highlight sheen
 * into a standard Three.js MeshPhysicalMaterial using onBeforeCompile.
 */
export function applyRainRippleShader(
  material: THREE.MeshPhysicalMaterial,
  timeUniform: { value: number }
) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRippleTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWorldPosRipple;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vWorldPosRipple = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uRippleTime;
        varying vec3 vWorldPosRipple;

        float rippleHash(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        float rippleRing(vec2 p, float t) {
          vec2 cell = floor(p);
          vec2 local = fract(p);
          float seed = rippleHash(cell);
          float phase = fract(t * (0.65 + seed * 0.45) + seed * 7.3);
          vec2 center = vec2(seed, rippleHash(cell + 17.1)) * 0.65 + 0.175;
          float d = length(local - center);
          float radius = phase * 0.46;
          float ring = (1.0 - smoothstep(0.0, 0.055, abs(d - radius))) * (1.0 - phase);
          return ring;
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        vec2 rpr = vWorldPosRipple.xz * 0.62;
        float rSpec = rippleRing(rpr, uRippleTime)
                    + rippleRing(rpr + vec2(0.5, 0.3), uRippleTime + 0.37);
        float wetFade = 1.0 - smoothstep(0.28, 0.72, roughnessFactor);
        diffuseColor.rgb += vec3(rSpec * 0.055 * (0.35 + wetFade));
        roughnessFactor = clamp(roughnessFactor - rSpec * 0.14, 0.30, 1.0);`
      );
  };
  material.customProgramCacheKey = () => 'black-veil-rain-ripple-v4';
}
