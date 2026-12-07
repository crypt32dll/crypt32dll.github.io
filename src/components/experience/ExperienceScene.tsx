'use client'

import { PerformanceMonitor } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Bloom, ChromaticAberration, EffectComposer, Vignette } from '@react-three/postprocessing'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Color, type PerspectiveCamera, type PointLight, Vector2 } from 'three'
import { CinematicAuraField } from '@/components/experience/CinematicAuraField'
import { SpriteNebula } from '@/components/experience/SpriteNebula'
import { PortfolioCanvas } from '@/components/three/SceneCanvas'
import {
  bumpLoadProgress,
  experienceState,
  markExperienceReady,
  type QualityTier,
  resolveQualityTier,
  sampleCamera,
  setPaused,
  setQualityTier,
  syncSmoothFromProgress,
} from '@/lib/experience-state'
import { type RenderBudget, resolveBloomIntensity, resolveRenderBudget } from '@/lib/render-budget'
import { useReducedMotion } from '@/lib/use-reduced-motion'

function CameraRig({ animate }: { animate: boolean }) {
  const { camera } = useThree()
  const frames = useRef(0)
  const lastFov = useRef(-1)
  const lastProgress = useRef(-1)

  useFrame((_state, delta) => {
    if (experienceState.paused) return

    frames.current += 1
    if (frames.current === 2) markExperienceReady()

    syncSmoothFromProgress(delta, animate)

    const p = experienceState.smooth
    // Skip camera work when demand-mode and progress hasn't moved
    if (!animate && Math.abs(p - lastProgress.current) < 0.0005 && frames.current > 3) {
      return
    }
    lastProgress.current = p

    const key = sampleCamera(p)
    const px = experienceState.reduced ? 0 : experienceState.pointerX
    const py = experienceState.reduced ? 0 : experienceState.pointerY

    const targetX = key.position[0] + px * 0.55
    const targetY = key.position[1] + py * 0.32
    const targetZ = key.position[2]

    const lerp = animate ? 0.09 : 1
    camera.position.x += (targetX - camera.position.x) * lerp
    camera.position.y += (targetY - camera.position.y) * lerp
    camera.position.z += (targetZ - camera.position.z) * lerp
    camera.lookAt(key.lookAt[0] + px * 0.12, key.lookAt[1] + py * 0.07, key.lookAt[2])

    const persp = camera as PerspectiveCamera
    if (persp.isPerspectiveCamera) {
      const nextFov = key.fov
      const fov = persp.fov + (nextFov - persp.fov) * lerp
      if (Math.abs(fov - lastFov.current) > 0.015) {
        persp.fov = fov
        persp.updateProjectionMatrix()
        lastFov.current = fov
      } else {
        persp.fov = fov
      }
    }
  })

  return null
}

function AtmosphereLights({ animate }: { animate: boolean }) {
  const rim = useRef<PointLight>(null)
  const accent = useRef(new Color('#d6b28a'))
  const t0 = useRef(0)

  useFrame((_state, delta) => {
    if (experienceState.paused) return
    if (!animate) {
      // Static rim for reduced / demand frames
      if (rim.current) {
        accent.current.set(experienceState.accent)
        rim.current.color.copy(accent.current)
        rim.current.intensity = experienceState.dark ? 0.95 : 0.5
        rim.current.position.set(3.2, 2.4, -2.8)
      }
      return
    }
    // Skip light orbit while scrolling hard — camera/morph already move enough
    if (Math.abs(experienceState.scrollVelocity) > 0.4) return

    accent.current.set(experienceState.accent)
    t0.current += delta / 1.4
    const t = t0.current
    const dark = experienceState.dark
    if (rim.current) {
      rim.current.color.copy(accent.current)
      rim.current.intensity = (dark ? 1.05 : 0.55) * (0.9 + Math.sin(t) * 0.1)
      rim.current.position.set(Math.sin(t * 0.4) * 4.2, 2.4, -Math.cos(t * 0.4) * 3.4)
    }
  })

  return (
    <>
      <ambientLight intensity={experienceState.dark ? 0.35 : 0.55} />
      <directionalLight
        position={[3.5, 6, 2]}
        intensity={experienceState.dark ? 0.35 : 0.55}
        color="#f5f2eb"
      />
      <pointLight ref={rim} distance={22} decay={2} />
    </>
  )
}

function ThemeFog() {
  const { scene, gl } = useThree()
  const lastPaper = useRef('')
  useFrame(() => {
    const paper = experienceState.paper
    if (paper === lastPaper.current) return
    lastPaper.current = paper
    if (scene.fog && 'color' in scene.fog) {
      ;(scene.fog as { color: Color }).color.set(paper)
    }
    gl.setClearColor(paper, 1)
  })
  return <fog attach="fog" args={[experienceState.paper, 14, 32]} />
}

function PostFX({ budget }: { budget: RenderBudget }) {
  const bloomEffect = useRef<{ intensity: number } | null>(null)
  const chromaEffect = useRef<{ offset: Vector2 } | null>(null)
  const lastBloom = useRef(-1)

  useFrame(() => {
    if (bloomEffect.current) {
      const next = resolveBloomIntensity(experienceState.bloomIntensity, budget)
      if (Math.abs(next - lastBloom.current) > 0.004) {
        bloomEffect.current.intensity = next
        lastBloom.current = next
      }
    }
    if (chromaEffect.current && budget.allowChromatic) {
      const c = experienceState.chromaticIntensity * 0.002
      chromaEffect.current.offset.set(c, c * 0.55)
    }
  })

  if (!budget.postFx) return null

  return (
    <EffectComposer multisampling={budget.multisampling} enableNormalPass={false}>
      <Bloom
        ref={bloomEffect as never}
        intensity={budget.bloomCap}
        luminanceThreshold={budget.bloomThreshold}
        luminanceSmoothing={0.32}
        mipmapBlur
      />
      {budget.allowChromatic ? (
        <ChromaticAberration
          ref={chromaEffect as never}
          offset={new Vector2(0.0008, 0.0004)}
          radialModulation
          modulationOffset={0.4}
        />
      ) : null}
      <Vignette eskil={false} offset={0.28} darkness={budget.vignetteDarkness} />
    </EffectComposer>
  )
}

function VisibilityGate({ onPaused }: { onPaused: (paused: boolean) => void }) {
  useEffect(() => {
    const apply = (paused: boolean) => {
      setPaused(paused)
      onPaused(paused)
    }
    const onVis = () => apply(document.hidden)
    onVis()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [onPaused])
  return null
}

/** Invalidate R3F on scroll/theme — coalesced to one frame, capped ~24fps while scrolling. */
function DemandInvalidator({ enabled }: { enabled: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  const lastPaper = useRef(experienceState.paper)

  useEffect(() => {
    if (!enabled) return
    let boots = 0
    let raf = 0
    let lastKick = 0
    const boot = () => {
      invalidate()
      boots += 1
      if (boots < 3) raf = requestAnimationFrame(boot)
    }
    boot()

    const kick = (force = false) => {
      const now = performance.now()
      // Cap ~12fps while scrolling — enough for morph, cheap for main thread
      if (!force && now - lastKick < 80) return
      lastKick = now
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => invalidate())
    }
    const onScroll = () => kick()
    window.addEventListener('scroll', onScroll, { passive: true })
    const id = window.setInterval(() => {
      if (experienceState.paper !== lastPaper.current) {
        lastPaper.current = experienceState.paper
        kick(true)
      }
    }, 500)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.clearInterval(id)
      cancelAnimationFrame(raf)
    }
  }, [enabled, invalidate])

  return null
}

function ExperienceWorld({
  animate,
  budget,
  onTierDecline,
}: {
  animate: boolean
  budget: RenderBudget
  onTierDecline: () => void
}) {
  return (
    <>
      <ThemeFog />
      <AtmosphereLights animate={animate} />
      <CameraRig animate={animate} />
      <DemandInvalidator enabled={!budget.continuous && (budget.aura || budget.particles > 0)} />
      {budget.continuous ? (
        <PerformanceMonitor onDecline={onTierDecline} flipflops={1} factor={0.8} step={0.2} />
      ) : null}
      {budget.aura ? <CinematicAuraField animate={animate} octaves={budget.auraOctaves} /> : null}
      {animate && budget.particles > 0 ? (
        <SpriteNebula count={budget.particles} animate={animate} />
      ) : null}
      <PostFX budget={budget} />
    </>
  )
}

type ExperienceSceneProps = {
  className?: string
}

export function ExperienceScene({ className }: ExperienceSceneProps) {
  const reduced = useReducedMotion()
  const [tier, setTier] = useState<QualityTier>('balanced')
  const [pausedRender, setPausedRender] = useState(false)

  useEffect(() => {
    bumpLoadProgress(0.25)
    const mobile = window.matchMedia('(max-width: 768px)').matches
    const saveData =
      'connection' in navigator &&
      Boolean(
        (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
      )
    const next = resolveQualityTier({ mobile, saveData, reduced })
    setTier(next)
    setQualityTier(next)

    const vv = window.visualViewport
    const onViewport = () => window.dispatchEvent(new Event('resize'))
    vv?.addEventListener('resize', onViewport)
    vv?.addEventListener('scroll', onViewport)
    return () => {
      vv?.removeEventListener('resize', onViewport)
      vv?.removeEventListener('scroll', onViewport)
    }
  }, [reduced])

  const budget = useMemo(() => resolveRenderBudget(tier), [tier])
  const continuous = budget.continuous && !reduced && !pausedRender

  const onTierDecline = () => {
    setTier((current) => {
      if (current === 'cinematic') {
        setQualityTier('balanced')
        return 'balanced'
      }
      if (current === 'balanced') {
        setQualityTier('lite')
        return 'lite'
      }
      return current
    })
  }

  return (
    <PortfolioCanvas
      className={className ?? 'experience-gl absolute inset-0 !h-full !w-full'}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        minHeight: '100%',
        display: 'block',
      }}
      lights="none"
      dpr={budget.dpr}
      antialias={budget.antialias}
      alpha={false}
      preserveDrawingBuffer={false}
      frameloop={continuous ? 'always' : 'demand'}
      camera={{ position: [0.05, 0.2, 6.2], fov: 42, near: 0.1, far: 60 }}
      onCreated={({ gl, invalidate }) => {
        bumpLoadProgress(0.5)
        gl.setClearColor(experienceState.paper, 1)
        gl.setPixelRatio(Math.min(window.devicePixelRatio, budget.dpr[1] ?? 1.5))
        requestAnimationFrame(() => {
          window.dispatchEvent(new Event('resize'))
          invalidate()
        })
      }}
    >
      {({ animate }) => (
        <>
          <VisibilityGate onPaused={setPausedRender} />
          <ExperienceWorld animate={animate} budget={budget} onTierDecline={onTierDecline} />
        </>
      )}
    </PortfolioCanvas>
  )
}
