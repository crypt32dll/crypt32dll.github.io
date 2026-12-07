'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  Color,
  MathUtils,
  type Mesh,
  type PerspectiveCamera,
  PlaneGeometry,
  ShaderMaterial,
} from 'three'
import { experienceState } from '@/lib/experience-state'

type Props = { animate: boolean; octaves?: number }

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const FRAG = /* glsl */ `
precision mediump float;

uniform float uTime;
uniform float uProgress;
uniform vec2 uPointer;
uniform vec3 uAccent;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform float uDark;
uniform float uIntensity;
uniform float uReadable;
uniform float uOctaves;

varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) {
    if (float(i) >= uOctaves) break;
    v += a * noise(p);
    p = m * p;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(1.7, 1.0);
  p += uPointer * 0.06;

  float t = uTime;
  float prog = uProgress;

  vec2 q = p;
  q.x += fbm(p * 1.35 + vec2(t * 0.06, prog * 1.6)) * 0.48;
  q.y += fbm(p * 1.15 + vec2(-t * 0.045, prog * 1.1)) * 0.4;

  float n1 = fbm(q * 2.1 + t * 0.1);
  float ribbons = smoothstep(0.45, 0.74, n1);

  // Skip second fbm when lite (uOctaves <= 2)
  if (uOctaves > 2.5) {
    float n2 = fbm(q * 3.2 - t * 0.07 + prog * 1.8);
    ribbons *= smoothstep(0.8, 0.52, n2);
  }

  float streak = exp(-abs(p.y + sin(t * 0.35 + prog * 2.6) * 0.12) * 16.0);
  streak *= 0.3 + 0.7 * smoothstep(0.95, 0.12, abs(p.x));

  vec2 orbA = vec2(-0.32 + prog * 0.48, 0.18 + sin(t * 0.28) * 0.07);
  vec2 orbB = vec2(0.38 - prog * 0.36, -0.12 + cos(t * 0.22) * 0.09);
  float glowA = exp(-dot(p - orbA, p - orbA) * 7.2);
  float glowB = exp(-dot(p - orbB, p - orbB) * 5.8);

  float radial = length(p);
  float haze = smoothstep(1.4, 0.12, radial);

  vec3 base = mix(uPaper, uInk * 0.06, uDark);
  vec3 mist = mix(uPaper, uAccent, 0.22 + prog * 0.2);
  vec3 col = base;
  float fx = uIntensity * (1.0 - uReadable * 0.55);
  col = mix(col, mist, ribbons * 0.32 * fx * haze);
  col += uAccent * (glowA * 0.28 + glowB * 0.2) * fx;
  col += uAccent * streak * (0.1 + prog * 0.14) * fx;
  col = mix(col, mix(col, uAccent, 0.1), smoothstep(0.25, 0.9, prog) * fx * 0.6);

  if (uReadable < 0.75) {
    float grain = (hash(uv * vec2(1600.0, 900.0) + t * 40.0) - 0.5) * 0.02;
    col += grain * (1.0 - uReadable);
  }

  gl_FragColor = vec4(col, 1.0);
}
`

/**
 * Camera-locked fullscreen aura — always covers the viewport on desktop + mobile.
 */
export function CinematicAuraField({ animate, octaves = 3 }: Props) {
  const mesh = useRef<Mesh>(null)
  const { camera, size } = useThree()
  const accent = useRef(new Color('#d6b28a'))
  const paper = useRef(new Color('#07080b'))
  const ink = useRef(new Color('#f3f1ec'))
  const clock = useRef(0)
  const lastProgress = useRef(-1)
  const lastSize = useRef({ w: 0, h: 0 })

  const geometry = useMemo(() => new PlaneGeometry(1, 1), [])
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: false,
        depthWrite: false,
        depthTest: false,
        uniforms: {
          uTime: { value: 0 },
          uProgress: { value: 0 },
          uPointer: { value: [0, 0] },
          uAccent: { value: new Color('#d6b28a') },
          uPaper: { value: new Color('#07080b') },
          uInk: { value: new Color('#f3f1ec') },
          uDark: { value: 1 },
          uIntensity: { value: 0.85 },
          uReadable: { value: 0.55 },
          uOctaves: { value: octaves },
        },
        vertexShader: VERT,
        fragmentShader: FRAG,
      }),
    [octaves],
  )

  useFrame((_s, delta) => {
    if (experienceState.paused) return
    const living = animate && !experienceState.reduced
    const p = experienceState.smooth
    const vel = Math.abs(experienceState.scrollVelocity)
    const scrollingHard = vel > 0.35
    const sizeChanged = lastSize.current.w !== size.width || lastSize.current.h !== size.height
    const progressChanged = Math.abs(p - lastProgress.current) > 0.0008

    // Demand/lite: skip work when nothing meaningful changed
    if (!living && !progressChanged && !sizeChanged && clock.current !== 0) {
      return
    }
    // During hard scroll keep morph progress but freeze idle time noise
    if (living && scrollingHard && !progressChanged && !sizeChanged) {
      return
    }

    if (living) clock.current += scrollingHard ? delta * 0.15 : delta
    else clock.current = p * 8

    lastProgress.current = p
    lastSize.current = { w: size.width, h: size.height }

    accent.current.set(experienceState.accent)
    paper.current.set(experienceState.paper)
    ink.current.set(experienceState.ink)

    const narrow = size.width < 768
    material.uniforms.uTime.value = clock.current
    material.uniforms.uProgress.value = p
    material.uniforms.uPointer.value = [
      experienceState.pointerX * (living && !narrow ? 1 : 0),
      experienceState.pointerY * (living && !narrow ? 1 : 0),
    ]
    material.uniforms.uAccent.value.copy(accent.current)
    material.uniforms.uPaper.value.copy(paper.current)
    material.uniforms.uInk.value.copy(ink.current)
    material.uniforms.uDark.value = experienceState.dark ? 1 : 0
    material.uniforms.uOctaves.value = octaves
    // Still mode: keep a clear frozen field (not a blank paper wash)
    if (!living) {
      material.uniforms.uIntensity.value = narrow ? 0.72 : 0.88
      material.uniforms.uReadable.value = narrow ? 0.55 : 0.42
    } else {
      // Hero idle: stronger living field so showcase reads before first scroll
      const heroBoost = 1 - Math.min(1, p * 3.2)
      const baseLo = narrow ? 0.48 : 0.62
      const baseHi = narrow ? 0.72 : 0.92
      material.uniforms.uIntensity.value = MathUtils.lerp(
        baseLo + heroBoost * 0.12,
        baseHi,
        Math.min(
          1,
          Math.abs(experienceState.scrollVelocity) * 0.45 +
            experienceState.bloomIntensity +
            heroBoost * 0.35,
        ),
      )
      material.uniforms.uReadable.value = narrow ? 0.72 - heroBoost * 0.12 : 0.58 - heroBoost * 0.14
    }

    const m = mesh.current
    if (!m) return
    const cam = camera as PerspectiveCamera
    const dist = 1.6
    m.position.copy(cam.position)
    m.quaternion.copy(cam.quaternion)
    m.translateZ(-dist)
    const vFov = (cam.fov * Math.PI) / 180
    const height = 2 * Math.tan(vFov / 2) * dist
    const aspect = size.width / Math.max(size.height, 1)
    const width = height * aspect
    m.scale.set(width * 1.22, height * 1.22, 1)
  })

  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={material}
      frustumCulled={false}
      renderOrder={-20}
    />
  )
}
