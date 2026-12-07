'use client'

import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { ProjectCard } from '@/components/projects/ProjectCard'
import type { Project } from '@/content/projects'
import type { Locale } from '@/content/types'
import { useReducedMotion } from '@/lib/use-reduced-motion'
import { cn } from '@/lib/utils'

type Props = {
  projects: Project[]
  locale: Locale
}

const arrowClass = cn(
  'absolute top-1/2 z-20 flex size-11 -translate-y-1/2 items-center justify-center',
  'rounded-[var(--radius)] bg-paper-elevated/95 text-ink',
  'transition-colors hover:text-accent',
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
  'disabled:pointer-events-none disabled:opacity-30',
  // Keep off card centers on phones; swipe is the primary mobile control.
  'max-md:hidden',
)

/**
 * Native overflow carousel — scroll-snap keeps cards aligned.
 * Custom pointer-drag was swallowing link clicks on Chrome (desktop + mobile).
 */
export function WorkCarousel({ projects, locale }: Props) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLUListElement>(null)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)
  const reduced = useReducedMotion()

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    const sync = () => {
      const max = viewport.scrollWidth - viewport.clientWidth
      setAtStart(viewport.scrollLeft <= 2)
      setAtEnd(max <= 2 || viewport.scrollLeft >= max - 2)
    }

    sync()
    viewport.addEventListener('scroll', sync, { passive: true })
    const ro = new ResizeObserver(sync)
    ro.observe(viewport)
    if (trackRef.current) ro.observe(trackRef.current)
    window.addEventListener('resize', sync)
    return () => {
      viewport.removeEventListener('scroll', sync)
      window.removeEventListener('resize', sync)
      ro.disconnect()
    }
  }, [projects.length])

  const go = (dir: -1 | 1) => {
    const viewport = viewportRef.current
    const track = trackRef.current
    if (!viewport || !track) return
    const cards = Array.from(track.children) as HTMLElement[]
    if (!cards.length) return

    const viewLeft = viewport.getBoundingClientRect().left
    let best = 0
    let bestDist = Number.POSITIVE_INFINITY
    cards.forEach((card, i) => {
      const dist = Math.abs(card.getBoundingClientRect().left - viewLeft)
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    })

    const next = Math.min(cards.length - 1, Math.max(0, best + dir))
    const card = cards[next]
    if (!card) return
    const pad = Number.parseFloat(getComputedStyle(viewport).scrollPaddingLeft) || 0
    const delta = card.getBoundingClientRect().left - viewLeft
    viewport.scrollTo({
      left: viewport.scrollLeft + delta - pad,
      behavior: reduced ? 'auto' : 'smooth',
    })
  }

  return (
    <div className="work-carousel relative">
      <button
        type="button"
        className={cn(arrowClass, 'left-[max(0.5rem,calc((100vw-72rem)/2-0.25rem))]')}
        aria-label={locale === 'de' ? 'Vorheriges Projekt' : 'Previous project'}
        disabled={atStart}
        onClick={() => go(-1)}
      >
        <CaretLeft weight="bold" className="size-5" aria-hidden />
      </button>
      <button
        type="button"
        className={cn(arrowClass, 'right-[max(0.5rem,calc((100vw-72rem)/2-0.25rem))]')}
        aria-label={locale === 'de' ? 'Nächstes Projekt' : 'Next project'}
        disabled={atEnd}
        onClick={() => go(1)}
      >
        <CaretRight weight="bold" className="size-5" aria-hidden />
      </button>

      <div ref={viewportRef} className="work-carousel__viewport">
        <ul
          ref={trackRef}
          className="flex w-max items-stretch gap-6 px-[max(1.25rem,calc((100vw-72rem)/2+1.25rem))] md:gap-8"
        >
          {projects.map((project) => (
            <ProjectCard
              key={project.slug}
              project={project}
              locale={locale}
              density="teaser"
              className="w-[min(78vw,22rem)] shrink-0 md:w-[24rem]"
            />
          ))}
        </ul>
      </div>
    </div>
  )
}
