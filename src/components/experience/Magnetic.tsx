'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { type ReactNode, useRef } from 'react'
import { useFinePointer } from '@/lib/use-fine-pointer'
import { useReducedMotion } from '@/lib/use-reduced-motion'
import { cn } from '@/lib/utils'

gsap.registerPlugin(useGSAP)

type MagneticProps = {
  children: ReactNode
  className?: string
  strength?: number
}

/** Pointer pull — fine pointers only. quickTo reuses one tween (GSAP perf). */
export function Magnetic({ children, className, strength = 0.35 }: MagneticProps) {
  const root = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const fine = useFinePointer()

  useGSAP(
    () => {
      const el = root.current
      if (!el || reduced || !fine) return

      const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' })
      const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' })

      const onMove = (e: PointerEvent) => {
        const rect = el.getBoundingClientRect()
        xTo((e.clientX - rect.left - rect.width / 2) * strength)
        yTo((e.clientY - rect.top - rect.height / 2) * strength)
      }
      const onLeave = () => {
        xTo(0)
        yTo(0)
      }

      el.addEventListener('pointermove', onMove)
      el.addEventListener('pointerleave', onLeave)
      return () => {
        el.removeEventListener('pointermove', onMove)
        el.removeEventListener('pointerleave', onLeave)
        gsap.set(el, { clearProps: 'transform' })
      }
    },
    { scope: root, dependencies: [reduced, fine, strength], revertOnUpdate: true },
  )

  return (
    <div
      ref={root}
      className={cn('inline-flex will-change-transform', className)}
      data-cursor="magnetic"
    >
      {children}
    </div>
  )
}
