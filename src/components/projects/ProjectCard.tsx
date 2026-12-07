'use client'

import { useEffect, useRef, ViewTransition } from 'react'
import { ProjectCover } from '@/components/projects/ProjectCover'
import type { Project } from '@/content/projects'
import { type Locale, t } from '@/content/types'
import { Link, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'

type Density = 'teaser' | 'index'

type ProjectCardProps = {
  project: Project
  locale: Locale
  density?: Density
  className?: string
  reveal?: boolean
}

const aspect: Record<Density, string> = {
  teaser: 'aspect-[4/3]',
  index: 'aspect-[16/10]',
}

const titleSize: Record<Density, string> = {
  teaser: 'text-xl',
  index: 'text-2xl',
}

/** iOS WebKit jitter + rubber-band needs a wider tap slop than Android. */
const TAP_SLOP_PX = 28

export function ProjectCard({
  project,
  locale,
  density = 'teaser',
  className,
  reveal = false,
}: ProjectCardProps) {
  const router = useRouter()
  const meta =
    density === 'teaser' ? t(project.role, locale) : project.stack.slice(0, 3).join(' · ')
  const isTeaser = density === 'teaser'
  const sharedName = `project-${project.slug}`
  const href = `/work/${project.slug}`
  const linkRef = useRef<HTMLAnchorElement | null>(null)
  const touch = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const openedByTouch = useRef(false)

  /**
   * iPhone Chrome/Safari: touches inside overflow-x often get pointercancel when
   * WebKit claims the gesture for scrolling — pointerup never fires and the
   * synthetic click is dropped. touchend still fires; navigate from that.
   */
  useEffect(() => {
    if (!isTeaser) return
    const el = linkRef.current
    if (!el) return

    const onTouchStart = (event: TouchEvent) => {
      const point = event.changedTouches[0]
      if (!point) return
      touch.current = { x: point.clientX, y: point.clientY, moved: false }
      openedByTouch.current = false
    }

    const onTouchMove = (event: TouchEvent) => {
      const state = touch.current
      const point = event.changedTouches[0]
      if (!state || !point) return
      const dx = point.clientX - state.x
      const dy = point.clientY - state.y
      if (dx * dx + dy * dy > TAP_SLOP_PX * TAP_SLOP_PX) {
        state.moved = true
      }
    }

    const open = () => {
      openedByTouch.current = true
      // No view-transition types on touch — VT is flaky in iOS WebKit and can
      // swallow the navigation after preventDefault on the click path.
      router.push(href)
    }

    const onTouchEnd = (event: TouchEvent) => {
      const state = touch.current
      touch.current = null
      if (!state || state.moved) return
      // Own the gesture so WebKit does not wait for a click that never comes.
      event.preventDefault()
      open()
    }

    const onTouchCancel = () => {
      // Keep touch.current — iOS often cancels the pointer but still ends the touch.
      // Only clear if we never got a start (defensive).
    }

    const onClick = (event: MouseEvent) => {
      if (openedByTouch.current) {
        event.preventDefault()
        event.stopPropagation()
        openedByTouch.current = false
      }
    }

    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: true })
    el.addEventListener('touchend', onTouchEnd, { passive: false })
    el.addEventListener('touchcancel', onTouchCancel, { passive: true })
    el.addEventListener('click', onClick)

    return () => {
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      el.removeEventListener('touchend', onTouchEnd)
      el.removeEventListener('touchcancel', onTouchCancel)
      el.removeEventListener('click', onClick)
    }
  }, [href, isTeaser, router])

  return (
    <li
      className={cn(isTeaser && 'flex', className)}
      data-project-card={project.slug}
      {...(reveal ? { 'data-reveal': '' } : {})}
    >
      <Link
        ref={linkRef}
        href={href}
        prefetch
        transitionTypes={isTeaser ? undefined : ['nav-forward', 'project-open']}
        className={cn(
          'group block',
          isTeaser &&
            'work-carousel-card glass-panel flex h-full w-full flex-col overflow-hidden p-3',
        )}
        data-cursor="view"
        data-cursor-label={locale === 'de' ? 'Mehr' : 'View'}
        draggable={false}
      >
        <ViewTransition name={sharedName} share="project-morph" default="none">
          <div
            data-project-thumb
            className={cn(
              'relative shrink-0 overflow-hidden bg-line/30',
              aspect[density],
              isTeaser && 'rounded-[0.2rem]',
            )}
          >
            <ProjectCover
              slug={project.slug}
              className="pointer-events-none motion-safe-transform transition-transform duration-700 group-hover:scale-[1.03]"
            />
          </div>
        </ViewTransition>
        <div className={cn(isTeaser ? 'flex flex-1 flex-col px-1 pb-1 pt-3.5' : '')}>
          <p className={cn('text-sm', isTeaser ? 'text-ink-muted' : 'mt-4 text-ink-faint')}>
            {meta}
          </p>
          <h3
            className={cn(
              'mt-2 font-display font-semibold text-ink transition-colors group-hover:text-accent',
              titleSize[density],
            )}
          >
            {t(project.title, locale)}
          </h3>
          <p
            className={cn(
              'mt-2 leading-relaxed',
              isTeaser ? 'flex-1 text-sm text-ink/88' : 'text-ink-muted',
            )}
          >
            {t(project.summary, locale)}
          </p>
        </div>
      </Link>
    </li>
  )
}
