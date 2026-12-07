'use client'

import gsap from 'gsap'
import { type RefObject, useEffect } from 'react'

type Options = {
  /** Fraction of viewport height — element top must be above this to reveal. */
  threshold?: number
  selector?: string
  y?: number
  duration?: number
  enabled?: boolean
}

/**
 * Fade/slide elements in when they enter the current viewport.
 * Uses requestAnimationFrame + getBoundingClientRect (no ScrollTrigger).
 */
export function useViewportReveal(
  rootRef: RefObject<HTMLElement | null>,
  key: string | number,
  {
    threshold = 0.92,
    selector = '[data-case-reveal]',
    y = 24,
    duration = 0.7,
    enabled = true,
  }: Options = {},
): void {
  useEffect(() => {
    const root = rootRef.current
    if (!root || !enabled) return

    const nodes = Array.from(root.querySelectorAll<HTMLElement>(selector))
    if (!nodes.length) return

    gsap.set(nodes, { opacity: 0, y })
    const pending = new Set(nodes)
    let raf = 0
    let running = true

    const reveal = (node: HTMLElement) => {
      pending.delete(node)
      gsap.to(node, {
        opacity: 1,
        y: 0,
        duration,
        ease: 'power2.out',
        overwrite: true,
        onComplete: () => {
          node.dataset.revealVisible = 'true'
        },
      })
    }

    const tick = () => {
      if (!running) return
      const limit = window.innerHeight * threshold

      for (const node of pending) {
        const rect = node.getBoundingClientRect()
        if (rect.top < limit && rect.bottom > 0) {
          reveal(node)
        }
      }

      if (pending.size > 0) {
        raf = requestAnimationFrame(tick)
      }
    }

    raf = requestAnimationFrame(tick)

    return () => {
      running = false
      cancelAnimationFrame(raf)
      gsap.killTweensOf(nodes)
    }
  }, [rootRef, key, threshold, selector, y, duration, enabled])
}
