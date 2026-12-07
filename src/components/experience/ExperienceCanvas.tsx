'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { DeferredCanvas } from '@/components/three/DeferredCanvas'
import { completeIntroImmediately } from '@/lib/experience-state'
import { useReducedMotion } from '@/lib/use-reduced-motion'

const loadExperience = () =>
  import('@/components/experience/ExperienceScene').then((m) => ({ default: m.ExperienceScene }))

const CinematicOverlay = dynamic(
  () =>
    import('@/components/experience/CinematicOverlay').then((m) => ({
      default: m.CinematicOverlay,
    })),
  { ssr: false },
)

/**
 * Fixed cinematic stage — WebGL aura + sprite nebula + GSAP overlay.
 * Boots on idle during the intro so the first painted frame is ready.
 * Sized via inset + CSS stage rules so desktop/mobile always fill the viewport.
 */
export function ExperienceCanvas() {
  const reduced = useReducedMotion()
  const [showOverlay, setShowOverlay] = useState(false)

  useEffect(() => {
    if (reduced) completeIntroImmediately()
  }, [reduced])

  useEffect(() => {
    // Film grain/leak ticker fights scroll on phones — keep it desktop-only
    const mq = window.matchMedia('(pointer: fine) and (min-width: 769px)')
    const sync = () => setShowOverlay(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  return (
    <div
      className={`experience-stage pointer-events-none fixed inset-0 z-0 overflow-hidden${reduced ? ' experience-stage--still' : ''}`}
      aria-hidden="true"
      data-experience-stage
    >
      {/* CSS field always paints — WebGL may be demand/lite; still mode keeps presence */}
      <div className="experience-atmosphere absolute inset-0" />
      <div className="experience-still absolute inset-0" aria-hidden />
      <div className="experience-stage__canvas absolute inset-0">
        <DeferredCanvas
          load={loadExperience}
          mode="idle"
          delayMs={0}
          idleTimeoutMs={reduced ? 0 : 120}
          allowWhenReduced
          fallback={<div className="experience-fallback absolute inset-0" />}
        />
      </div>
      {!reduced && showOverlay ? <CinematicOverlay /> : null}
      <div className="experience-read-scrim" />
    </div>
  )
}
