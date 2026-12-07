'use client'

import { useEffect, useState } from 'react'
import { DeferredCanvas } from '@/components/three/DeferredCanvas'
import { isCoarsePointer } from '@/lib/device-orientation'
import {
  completeIntroImmediately,
  markExperienceReady,
  resolveQualityTier,
} from '@/lib/experience-state'
import { resolveRenderBudget } from '@/lib/render-budget'
import { useReducedMotion } from '@/lib/use-reduced-motion'

const loadExperience = () =>
  import('@/components/experience/ExperienceScene').then((m) => ({ default: m.ExperienceScene }))

/**
 * Fixed stage — CSS wash under the 3D glass morph field.
 * WebGL mounts on desktop; mobile / reduced stay CSS-still.
 */
export function ExperienceCanvas() {
  const reduced = useReducedMotion()
  const [mountGl, setMountGl] = useState(false)

  useEffect(() => {
    if (reduced) {
      completeIntroImmediately()
      setMountGl(false)
      return
    }

    const mobile = window.matchMedia('(max-width: 768px)').matches
    const coarse = isCoarsePointer()
    const saveData =
      'connection' in navigator &&
      Boolean(
        (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
      )
    const tier = resolveQualityTier({ mobile: mobile || coarse, saveData, reduced })
    const budget = resolveRenderBudget(tier)
    const needsGl = budget.particles > 0
    setMountGl(needsGl)
    if (!needsGl) markExperienceReady()
  }, [reduced])

  const still = reduced || !mountGl

  return (
    <div
      className={`experience-stage pointer-events-none fixed inset-0 z-0 overflow-hidden${still ? ' experience-stage--still' : ''}`}
      aria-hidden="true"
      data-experience-stage
    >
      <div className="experience-atmosphere absolute inset-0" />
      <div className="experience-still absolute inset-0" aria-hidden />
      {mountGl ? (
        <div className="experience-stage__canvas absolute inset-0">
          <DeferredCanvas
            load={loadExperience}
            mode="idle"
            delayMs={0}
            idleTimeoutMs={140}
            allowWhenReduced
            fallback={<div className="experience-fallback absolute inset-0" />}
          />
        </div>
      ) : null}
      <div className="experience-read-scrim" />
    </div>
  )
}
