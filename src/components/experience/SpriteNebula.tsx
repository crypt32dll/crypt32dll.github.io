'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  MathUtils,
  NormalBlending,
  type Points,
  PointsMaterial,
} from 'three'
import { CHAPTER_SCRIPT, experienceState } from '@/lib/experience-state'
import { createMorphBuffers, morphWeightsFromWindows } from '@/lib/morph-targets'

type Props = {
  count?: number
  animate: boolean
}

function createOrbSprite(size = 64): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return new CanvasTexture(canvas)

  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255, 252, 245, 1)')
  g.addColorStop(0.18, 'rgba(255, 236, 210, 0.85)')
  g.addColorStop(0.42, 'rgba(214, 178, 138, 0.35)')
  g.addColorStop(0.7, 'rgba(120, 100, 80, 0.08)')
  g.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  const flare = ctx.createLinearGradient(0, size / 2, size, size / 2)
  flare.addColorStop(0, 'rgba(214,178,138,0)')
  flare.addColorStop(0.5, 'rgba(255,240,220,0.35)')
  flare.addColorStop(1, 'rgba(214,178,138,0)')
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = flare
  ctx.fillRect(0, size / 2 - 1, size, 2)

  const tex = new CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

/**
 * Soft sprite nebula — idle ambient drift on the hero (showcase), morph on scroll.
 */
export function SpriteNebula({ count = 160, animate }: Props) {
  const points = useRef<Points>(null)
  const matRef = useRef<PointsMaterial>(null)
  const clock = useRef(0)
  const lastProgress = useRef(-1)
  const basePos = useRef(new Float32Array(count * 3))
  const scratch = useMemo(() => new Float32Array(count * 3), [count])
  const seeds = useMemo(() => {
    const s = new Float32Array(count)
    for (let i = 0; i < count; i++) s[i] = Math.random()
    return s
  }, [count])
  const { size } = useThree()

  const windows = useMemo(() => CHAPTER_SCRIPT.map((c) => ({ start: c.start, end: c.end })), [])

  const { geometry, material, buffers, map } = useMemo(() => {
    const geo = new BufferGeometry()
    const morphs = createMorphBuffers(count, [
      'lattice',
      'explode',
      'constellations',
      'helix',
      'core',
    ])
    const initial = morphs[0]!.slice()
    geo.setAttribute('position', new BufferAttribute(initial, 3))
    geo.setAttribute('aSeed', new BufferAttribute(seeds, 1))

    const sprite = createOrbSprite(64)
    const mat = new PointsMaterial({
      map: sprite,
      size: 0.42,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      color: new Color('#d6b28a'),
      opacity: 0.72,
      sizeAttenuation: true,
    })

    return { geometry: geo, material: mat, buffers: morphs, map: sprite }
  }, [count, seeds])

  useFrame((_state, delta) => {
    const mesh = points.current
    if (!mesh || experienceState.paused) return

    const living = animate && !experienceState.reduced
    if (!living) {
      const p = experienceState.smooth
      if (Math.abs(p - lastProgress.current) < 0.0008) return
      lastProgress.current = p
    } else {
      clock.current += delta
    }

    const p = experienceState.smooth
    const progressChanged = Math.abs(p - lastProgress.current) > 0.0008
    const time = clock.current

    // Hero showcase boost — more drift/spin before scroll takes over
    const heroBoost = 1 + (1 - Math.min(1, p * 3.2)) * 1.15
    const vel = Math.abs(experienceState.scrollVelocity)

    if (progressChanged || lastProgress.current < 0) {
      lastProgress.current = p
      const { a, b, t } = morphWeightsFromWindows(p, windows)
      const eased = t * t * (3 - 2 * t)
      const bufA = buffers[a]!
      const bufB = buffers[b]!
      const base = basePos.current
      for (let i = 0; i < count; i++) {
        const i3 = i * 3
        base[i3] = MathUtils.lerp(bufA[i3]!, bufB[i3]!, eased)
        base[i3 + 1] = MathUtils.lerp(bufA[i3 + 1]!, bufB[i3 + 1]!, eased)
        base[i3 + 2] = MathUtils.lerp(bufA[i3 + 2]!, bufB[i3 + 2]!, eased)
      }
    }

    const base = basePos.current
    const out = scratch
    // During fast scroll, skip per-particle sin drift — morph + transform only
    const scrollingHard = vel > 0.35
    const driftAmp = living && !scrollingHard ? 0.11 * heroBoost : 0

    if (progressChanged || driftAmp > 0 || lastProgress.current < 0) {
      for (let i = 0; i < count; i++) {
        const i3 = i * 3
        const seed = seeds[i]!
        out[i3] = base[i3]! + Math.sin(time * (0.42 + seed) + seed * 12) * driftAmp
        out[i3 + 1] =
          base[i3 + 1]! + Math.cos(time * (0.34 + seed * 0.4) + seed * 8) * driftAmp * 0.85
        out[i3 + 2] = base[i3 + 2]! + Math.sin(time * 0.28 + seed * 5) * driftAmp * 0.7
      }

      const attr = geometry.getAttribute('position') as BufferAttribute
      attr.array.set(out)
      attr.needsUpdate = true
    }

    const mat = matRef.current ?? material
    const narrow = size.width < 768
    mat.color.set(experienceState.accent)
    mat.opacity = experienceState.dark ? (narrow ? 0.4 : 0.55) * (0.85 + 0.15 * heroBoost) : 0.34
    mat.size =
      (narrow ? 0.24 : 0.34) * (0.92 + 0.12 * heroBoost) + Math.sin(p * Math.PI) * 0.06 + vel * 0.04
    mat.blending = experienceState.dark ? AdditiveBlending : NormalBlending

    const px = experienceState.pointerX
    const py = experienceState.pointerY
    // Continuous idle spin on hero — showcase before first scroll
    mesh.rotation.y = p * 0.45 + px * 0.12 + time * (scrollingHard ? 0 : 0.045 * heroBoost)
    mesh.rotation.x =
      -0.06 +
      py * 0.08 +
      Math.sin(p * Math.PI) * 0.04 +
      (scrollingHard ? 0 : Math.sin(time * 0.2) * 0.03)
    mesh.position.set(0.2, 0.08 - p * 0.15, -0.35)
    mesh.scale.setScalar((narrow ? 1.0 : 1.12) * (0.96 + 0.08 * heroBoost))
  })

  return (
    <points ref={points} geometry={geometry} frustumCulled={false} renderOrder={-1}>
      <primitive object={material} ref={matRef} attach="material" map={map} />
    </points>
  )
}
