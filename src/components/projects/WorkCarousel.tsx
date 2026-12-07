'use client'

import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import { ProjectCard } from '@/components/projects/ProjectCard'
import type { Project } from '@/content/projects'
import type { Locale } from '@/content/types'
import { useReducedMotion } from '@/lib/use-reduced-motion'
import { cn } from '@/lib/utils'

type Props = {
  projects: Project[]
  locale: Locale
}

/** Mouse can commit early; touch needs slack so a tap isn’t stolen by capture. */
const DRAG_THRESHOLD_MOUSE = 8
const DRAG_THRESHOLD_TOUCH = 22
const FLICK_VELOCITY = 0.35

const arrowClass = cn(
  'absolute top-1/2 z-20 flex size-11 -translate-y-1/2 items-center justify-center',
  'rounded-[var(--radius)] bg-paper-elevated/95 text-ink backdrop-blur-sm',
  'transition-colors hover:text-accent',
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
  'disabled:pointer-events-none disabled:opacity-30',
  // Arrows sit over the card edges on narrow screens — don’t eat the tap target.
  'max-md:hidden',
)

function nearestStopIndex(stops: number[], offset: number) {
  let best = 0
  let bestDist = Number.POSITIVE_INFINITY
  for (let i = 0; i < stops.length; i++) {
    const dist = Math.abs(stops[i]! - offset)
    if (dist < bestDist) {
      bestDist = dist
      best = i
    }
  }
  return best
}

export function WorkCarousel({ projects, locale }: Props) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLUListElement>(null)
  const [index, setIndex] = useState(0)
  const [stops, setStops] = useState<number[]>([0])
  const [maxTravel, setMaxTravel] = useState(0)
  const [dragOffset, setDragOffset] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  /** Touch Chrome swallows link clicks when a parent runs a pointer-drag. */
  const [coarse, setCoarse] = useState(false)
  const [nativeAtStart, setNativeAtStart] = useState(true)
  const [nativeAtEnd, setNativeAtEnd] = useState(false)
  const reduced = useReducedMotion()

  const drag = useRef({
    active: false,
    pointerId: -1,
    pointerType: 'mouse' as string,
    startX: 0,
    startY: 0,
    startOffset: 0,
    currentOffset: 0,
    lastX: 0,
    lastT: 0,
    velocity: 0,
    moved: false,
    /** Suppress the synthetic click only after a real horizontal drag. */
    suppressClick: false,
  })

  const measure = useCallback(() => {
    const viewport = viewportRef.current
    const track = trackRef.current
    if (!viewport || !track) return

    const cards = Array.from(track.children) as HTMLElement[]
    if (!cards.length) {
      setStops([0])
      setMaxTravel(0)
      return
    }

    const styles = getComputedStyle(track)
    const gap = Number.parseFloat(styles.columnGap || styles.gap) || 24
    const padL = Number.parseFloat(styles.paddingLeft) || 0
    const widths = cards.map((card) => card.getBoundingClientRect().width)
    // Padding lives on the track so trailing inset scrolls into view with the last card
    const travel = Math.max(0, track.scrollWidth - viewport.clientWidth)

    const positions: number[] = [0]
    let acc = padL
    for (let i = 0; i < widths.length - 1; i++) {
      acc += widths[i]! + gap
      const stop = acc - padL
      if (stop <= travel + 0.5) positions.push(stop)
      else break
    }
    if (travel > 0 && positions[positions.length - 1]! < travel - 0.5) {
      positions.push(travel)
    }

    setStops(positions)
    setMaxTravel(travel)
    setIndex((current) => Math.min(current, positions.length - 1))
  }, [])

  useEffect(() => {
    measure()
    const viewport = viewportRef.current
    if (!viewport) return
    const ro = new ResizeObserver(() => measure())
    ro.observe(viewport)
    if (trackRef.current) ro.observe(trackRef.current)
    return () => ro.disconnect()
  }, [measure, projects.length])

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)')
    const sync = () => setCoarse(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (!coarse) return
    const viewport = viewportRef.current
    if (!viewport) return
    const sync = () => {
      const max = viewport.scrollWidth - viewport.clientWidth
      setNativeAtStart(viewport.scrollLeft <= 2)
      setNativeAtEnd(max <= 2 || viewport.scrollLeft >= max - 2)
    }
    sync()
    viewport.addEventListener('scroll', sync, { passive: true })
    window.addEventListener('resize', sync)
    return () => {
      viewport.removeEventListener('scroll', sync)
      window.removeEventListener('resize', sync)
    }
  }, [coarse, projects.length])

  const maxIndex = Math.max(0, stops.length - 1)
  const settled = stops[Math.min(index, maxIndex)] ?? 0
  const offset = dragOffset ?? settled
  const atStart = coarse ? nativeAtStart : index <= 0 && dragOffset === null
  const atEnd = coarse ? nativeAtEnd : index >= maxIndex && dragOffset === null

  const go = (dir: -1 | 1) => {
    if (coarse) {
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
      return
    }
    setIndex((current) => Math.min(maxIndex, Math.max(0, current + dir)))
  }

  const finishDrag = useCallback(() => {
    const state = drag.current
    if (!state.active) return

    const wasMoved = state.moved
    const velocity = state.velocity
    state.active = false
    state.pointerId = -1
    state.velocity = 0
    state.moved = false
    if (!wasMoved) {
      state.suppressClick = false
      return
    }

    const current = state.currentOffset
    let next = nearestStopIndex(stops, current)

    if (Math.abs(velocity) >= FLICK_VELOCITY) {
      next = velocity > 0 ? Math.max(0, next - 1) : Math.min(maxIndex, next + 1)
    }

    setIndex(next)
    setDragOffset(null)
    setDragging(false)
    state.suppressClick = true

    window.setTimeout(() => {
      drag.current.suppressClick = false
    }, 120)
  }, [stops, maxIndex])

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || maxTravel <= 0) return
    // Let native <a> handling win for pen/mouse primary clicks that aren't grips.
    const state = drag.current
    state.active = true
    state.pointerId = event.pointerId
    state.pointerType = event.pointerType
    state.startX = event.clientX
    state.startY = event.clientY
    state.startOffset = settled
    state.currentOffset = settled
    state.lastX = event.clientX
    state.lastT = performance.now()
    state.velocity = 0
    state.moved = false
    state.suppressClick = false
    // Do not capture yet — capture retargets click away from card Links.
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = drag.current
    if (!state.active || event.pointerId !== state.pointerId) return

    const dx = event.clientX - state.startX
    const dy = event.clientY - state.startY
    const threshold =
      state.pointerType === 'touch' || state.pointerType === 'pen'
        ? DRAG_THRESHOLD_TOUCH
        : DRAG_THRESHOLD_MOUSE

    if (!state.moved) {
      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return
      // Vertical scroll intent — abort drag so the page / touch-pan-y can proceed.
      if (Math.abs(dy) > Math.abs(dx)) {
        state.active = false
        state.pointerId = -1
        return
      }
      state.moved = true
      setDragging(true)
      event.currentTarget.setPointerCapture(event.pointerId)
    }

    const now = performance.now()
    const dt = Math.max(1, now - state.lastT)
    state.velocity = ((event.clientX - state.lastX) / dt) * 16
    state.lastX = event.clientX
    state.lastT = now

    let next = state.startOffset - dx
    if (next < 0) next *= 0.35
    else if (next > maxTravel) next = maxTravel + (next - maxTravel) * 0.35

    state.currentOffset = next
    setDragOffset(next)
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = drag.current
    if (!state.active || event.pointerId !== state.pointerId) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    finishDrag()
  }

  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!drag.current.suppressClick) return
    event.preventDefault()
    event.stopPropagation()
    drag.current.suppressClick = false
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

      <div
        ref={viewportRef}
        className={cn(
          coarse
            ? 'work-carousel__viewport'
            : 'overflow-hidden touch-manipulation cursor-grab active:cursor-grabbing',
          !coarse && dragging && 'select-none',
        )}
        onPointerDown={coarse ? undefined : onPointerDown}
        onPointerMove={coarse ? undefined : onPointerMove}
        onPointerUp={coarse ? undefined : onPointerUp}
        onPointerCancel={coarse ? undefined : onPointerUp}
        onClickCapture={coarse ? undefined : onClickCapture}
      >
        <ul
          ref={trackRef}
          className={cn(
            'flex w-max items-stretch gap-6 px-[max(1.25rem,calc((100vw-72rem)/2+1.25rem))] md:gap-8',
            !coarse &&
              !reduced &&
              !dragging &&
              'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
          )}
          style={coarse ? undefined : { transform: `translate3d(${-offset}px, 0, 0)` }}
        >
          {projects.map((project) => (
            <ProjectCard
              key={project.slug}
              project={project}
              locale={locale}
              density="teaser"
              reveal
              className="w-[min(78vw,22rem)] shrink-0 md:w-[24rem]"
            />
          ))}
        </ul>
      </div>
    </div>
  )
}
