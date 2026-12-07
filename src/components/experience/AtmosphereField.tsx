'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useRef } from 'react'
import { isCoarsePointer } from '@/lib/device-orientation'
import { type ChapterId, experienceState, onActiveChapterChange } from '@/lib/experience-state'
import { useReducedMotion } from '@/lib/use-reduced-motion'

gsap.registerPlugin(useGSAP)

type PlanePose = { x: number; y: number; opacity: number; scale: number }

/** Architectural light biases per chapter — champagne washes across the void. */
const CHAPTER_POSES: Record<ChapterId, PlanePose[]> = {
  hero: [
    { x: 28, y: -18, opacity: 0.72, scale: 1.05 },
    { x: -32, y: 22, opacity: 0.45, scale: 1 },
    { x: 12, y: 28, opacity: 0.28, scale: 0.92 },
    { x: -8, y: -24, opacity: 0.22, scale: 1.12 },
  ],
  skills: [
    { x: -22, y: -12, opacity: 0.55, scale: 1.08 },
    { x: 34, y: 8, opacity: 0.5, scale: 0.95 },
    { x: -10, y: 30, opacity: 0.35, scale: 1.05 },
    { x: 18, y: -28, opacity: 0.2, scale: 1.18 },
  ],
  work: [
    { x: 18, y: 16, opacity: 0.48, scale: 1 },
    { x: -28, y: -8, opacity: 0.4, scale: 1.1 },
    { x: 36, y: -20, opacity: 0.32, scale: 0.9 },
    { x: -14, y: 26, opacity: 0.24, scale: 1.15 },
  ],
  about: [
    { x: -16, y: 10, opacity: 0.42, scale: 1.12 },
    { x: 24, y: -22, opacity: 0.38, scale: 1 },
    { x: 6, y: 24, opacity: 0.3, scale: 0.95 },
    { x: -30, y: -16, opacity: 0.18, scale: 1.2 },
  ],
  contact: [
    { x: 0, y: 6, opacity: 0.5, scale: 1.08 },
    { x: -24, y: -18, opacity: 0.34, scale: 1 },
    { x: 28, y: 20, opacity: 0.28, scale: 0.98 },
    { x: 10, y: -26, opacity: 0.16, scale: 1.14 },
  ],
}

/**
 * GSAP architectural atmosphere — soft light planes only (transform/opacity).
 * No WebGL, no blur filters, no 60fps ticker.
 */
export function AtmosphereField() {
  const root = useRef<HTMLDivElement>(null)
  const planes = useRef<HTMLDivElement[]>([])
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      if (reduced || isCoarsePointer()) return
      const nodes = planes.current.filter(Boolean)
      if (!nodes.length) return

      const applyPose = (id: ChapterId, duration = 1) => {
        const poses = CHAPTER_POSES[id]
        nodes.forEach((node, i) => {
          const pose = poses[i]
          if (!pose) return
          gsap.to(node, {
            xPercent: pose.x,
            yPercent: pose.y,
            opacity: pose.opacity,
            scale: pose.scale,
            duration,
            ease: 'power3.out',
            overwrite: 'auto',
          })
        })
      }

      applyPose(experienceState.activeChapter, 0)

      let raf = 0
      let lastPaint = 0
      let idle = 0
      let scrollingUntil = 0
      let moving = false

      const setMoving = (next: boolean) => {
        if (moving === next) return
        moving = next
        for (const node of nodes) {
          node.style.willChange = next ? 'transform, opacity' : 'auto'
        }
      }

      const paintIdle = (now: number) => {
        raf = 0
        if (experienceState.paused || document.hidden) return
        if (now - lastPaint < 50) return
        lastPaint = now
        if (now < scrollingUntil) return
        if (Math.abs(experienceState.scrollVelocity) > 0.35) return

        setMoving(true)
        idle += 0.016
        const p = experienceState.smooth
        const breathe = Math.sin(idle) * 0.5 + 0.5
        const base = CHAPTER_POSES[experienceState.activeChapter]

        nodes.forEach((node, i) => {
          const pose = base[i]
          if (!pose) return
          const driftX = Math.sin(idle * 0.55 + i * 1.1 + p * 2) * (2.2 + i * 0.4)
          const driftY = Math.cos(idle * 0.4 + i * 0.9) * (1.8 + i * 0.35)
          gsap.set(node, {
            xPercent: pose.x + driftX,
            yPercent: pose.y + driftY,
            opacity: pose.opacity * (0.92 + breathe * 0.08),
            scale: pose.scale + breathe * 0.012,
          })
        })
      }

      const kickIdle = () => {
        if (!raf) raf = requestAnimationFrame(paintIdle)
      }

      const onScroll = () => {
        scrollingUntil = performance.now() + 160
        setMoving(true)
        // Progress remap without scrubbing a long timeline
        const p = experienceState.smooth
        const base = CHAPTER_POSES[experienceState.activeChapter]
        nodes.forEach((node, i) => {
          const pose = base[i]
          if (!pose) return
          const pull = (p - 0.5) * (3 + i)
          gsap.to(node, {
            xPercent: pose.x + pull * (i % 2 === 0 ? 1 : -1),
            yPercent: pose.y + pull * 0.35,
            duration: 0.35,
            ease: 'power2.out',
            overwrite: 'auto',
          })
        })
      }

      const unsubChapter = onActiveChapterChange((id) => {
        applyPose(id, 1.05)
      })

      window.addEventListener('scroll', onScroll, { passive: true })
      const idlePulse = window.setInterval(kickIdle, 55)
      const stopMoving = window.setInterval(() => {
        if (performance.now() > scrollingUntil + 400) setMoving(false)
      }, 500)

      const onVis = () => {
        if (document.hidden) setMoving(false)
      }
      document.addEventListener('visibilitychange', onVis)

      return () => {
        unsubChapter()
        window.removeEventListener('scroll', onScroll)
        window.clearInterval(idlePulse)
        window.clearInterval(stopMoving)
        document.removeEventListener('visibilitychange', onVis)
        cancelAnimationFrame(raf)
        setMoving(false)
      }
    },
    { scope: root, dependencies: [reduced] },
  )

  if (reduced) return null

  return (
    <div ref={root} className="atmosphere-field" aria-hidden>
      {(['a', 'b', 'c', 'd'] as const).map((key, index) => (
        <div
          key={key}
          ref={(node) => {
            if (node) planes.current[index] = node
          }}
          className={`atmosphere-field__plane atmosphere-field__plane--${key}`}
        />
      ))}
    </div>
  )
}
