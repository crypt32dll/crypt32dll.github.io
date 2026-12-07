'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { experienceState, onActiveChapterChange } from '@/lib/experience-state'
import { useReducedMotion } from '@/lib/use-reduced-motion'

gsap.registerPlugin(useGSAP)

/**
 * DOM cinematic layer — film grain, light leaks, anamorphic flare.
 * quickSetter for per-frame updates (no tween allocation).
 */
export function CinematicOverlay() {
  const root = useRef<HTMLDivElement>(null)
  const leak = useRef<HTMLDivElement>(null)
  const flare = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const narrowMq = useRef<MediaQueryList | null>(null)

  useGSAP(
    () => {
      if (reduced || !root.current || !leak.current || !flare.current) return

      narrowMq.current = window.matchMedia('(max-width: 768px)')

      const rootOpacity = gsap.quickSetter(root.current, 'opacity')
      const leakOpacity = gsap.quickSetter(leak.current, 'opacity')
      const leakX = gsap.quickSetter(leak.current, 'xPercent')
      const leakY = gsap.quickSetter(leak.current, 'yPercent')
      const leakScale = gsap.quickSetter(leak.current, 'scale')
      const flareOpacity = gsap.quickSetter(flare.current, 'opacity')
      const flareX = gsap.quickSetter(flare.current, 'xPercent')
      const flareY = gsap.quickSetter(flare.current, 'yPercent')
      const flareRot = gsap.quickSetter(flare.current, 'rotation')

      let frame = 0
      const tick = () => {
        const narrow = narrowMq.current?.matches ?? false
        // Mobile: static CSS opacity already covers the look — skip per-frame setters
        if (narrow) {
          frame += 1
          if (frame % 4 !== 0) return
        }

        const p = experienceState.smooth
        const vel = Math.abs(experienceState.scrollVelocity)
        const dark = experienceState.dark

        rootOpacity(narrow ? (dark ? 0.18 : 0.1) : dark ? 0.34 : 0.22)
        leakOpacity((narrow ? 0.03 : 0.06) + p * 0.08 + vel * 0.03)
        leakX(-8 + p * 28)
        leakY(-6 + Math.sin(p * Math.PI * 2) * 10)
        leakScale(1 + p * 0.28 + vel * 0.04)
        flareOpacity((narrow ? 0.02 : 0.05) + experienceState.bloomIntensity * 0.35 + vel * 0.04)
        flareX(10 - p * 30)
        flareY(-20 + p * 25)
        flareRot(p * 18)
      }

      gsap.ticker.add(tick)
      return () => gsap.ticker.remove(tick)
    },
    { scope: root, dependencies: [reduced] },
  )

  useEffect(() => {
    if (reduced) return
    return onActiveChapterChange(() => {
      if (!flare.current) return
      gsap.fromTo(
        flare.current,
        { opacity: 0.16, scale: 0.9 },
        { opacity: 0.05, scale: 1.08, duration: 1.1, ease: 'power3.out', overwrite: 'auto' },
      )
    })
  }, [reduced])

  if (reduced) return null

  return (
    <div ref={root} className="cinematic-overlay" aria-hidden>
      <div ref={leak} className="cinematic-overlay__leak" />
      <div ref={flare} className="cinematic-overlay__flare" />
      <div className="cinematic-overlay__grain" />
    </div>
  )
}
