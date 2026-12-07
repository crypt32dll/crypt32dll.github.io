'use client'

import { type PointerEvent as ReactPointerEvent, useRef, ViewTransition } from 'react'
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

const TAP_SLOP_PX = 14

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
  const touchOrigin = useRef<{ x: number; y: number } | null>(null)
  const touchMoved = useRef(false)
  const navigatedFromTouch = useRef(false)

  const onPointerDown = (event: ReactPointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return
    touchOrigin.current = { x: event.clientX, y: event.clientY }
    touchMoved.current = false
    navigatedFromTouch.current = false
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLAnchorElement>) => {
    const origin = touchOrigin.current
    if (!origin) return
    const dx = event.clientX - origin.x
    const dy = event.clientY - origin.y
    if (dx * dx + dy * dy > TAP_SLOP_PX * TAP_SLOP_PX) {
      touchMoved.current = true
    }
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLAnchorElement>) => {
    const origin = touchOrigin.current
    touchOrigin.current = null
    if (!origin) return
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return
    if (touchMoved.current) return
    // Scroll-snap / overflow-x often cancel the synthetic click on mobile Chrome.
    // Navigate from the touch gesture itself when the finger barely moved.
    navigatedFromTouch.current = true
    router.push(href, { transitionTypes: ['nav-forward', 'project-open'] })
  }

  const onPointerCancel = () => {
    touchOrigin.current = null
    touchMoved.current = false
  }

  const onClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    // Avoid double navigation when pointerup already pushed the route.
    if (navigatedFromTouch.current) {
      event.preventDefault()
      navigatedFromTouch.current = false
    }
  }

  return (
    <li
      className={cn(isTeaser && 'flex', className)}
      data-project-card={project.slug}
      {...(reveal ? { 'data-reveal': '' } : {})}
    >
      <Link
        href={href}
        prefetch
        transitionTypes={['nav-forward', 'project-open']}
        className={cn(
          'group block',
          isTeaser &&
            'work-carousel-card glass-panel flex h-full w-full flex-col overflow-hidden p-3',
        )}
        data-cursor="view"
        data-cursor-label={locale === 'de' ? 'Mehr' : 'View'}
        draggable={false}
        onPointerDown={isTeaser ? onPointerDown : undefined}
        onPointerMove={isTeaser ? onPointerMove : undefined}
        onPointerUp={isTeaser ? onPointerUp : undefined}
        onPointerCancel={isTeaser ? onPointerCancel : undefined}
        onClick={isTeaser ? onClick : undefined}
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
