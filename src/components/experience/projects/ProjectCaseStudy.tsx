'use client'

import { ArrowLeft } from '@phosphor-icons/react'
import { useEffect, useRef, useState, ViewTransition } from 'react'
import {
  ProjectExperience,
  type ProjectSceneId,
} from '@/components/experience/projects/ProjectExperience'
import { ProjectCover } from '@/components/projects/ProjectCover'
import { Button } from '@/components/ui/Button'
import type { Project } from '@/content/projects'
import { type Locale, t } from '@/content/types'
import { Link } from '@/i18n/navigation'
import { useReducedMotion } from '@/lib/use-reduced-motion'
import { useViewportReveal } from '@/lib/use-viewport-reveal'
import { whenHeroCopyCanReveal } from '@/lib/view-transition-ready'

/** Keep in sync with `hero-copy-reveal` duration in globals.css */
const HERO_COPY_MS = 720

type Props = {
  project: Project
  locale: Locale
}

export function ProjectCaseStudy({ project, locale }: Props) {
  const root = useRef<HTMLElement>(null)
  const copyRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const sceneId = project.sceneId as ProjectSceneId | undefined
  const sharedName = `project-${project.slug}`
  const [bodyRevealReady, setBodyRevealReady] = useState(reduced)

  useEffect(() => {
    setBodyRevealReady(reduced)
  }, [reduced, project.slug])

  useEffect(() => {
    const copy = copyRef.current
    if (!copy) return

    if (reduced) {
      copy.classList.add('is-hero-revealed')
      setBodyRevealReady(true)
      return
    }

    let cancelled = false
    let fallbackId = 0
    copy.classList.remove('is-hero-revealed')
    setBodyRevealReady(false)

    const unlockBody = () => {
      if (!cancelled) setBodyRevealReady(true)
    }

    // Hero first, then body — body stays locked until hero animation ends.
    void whenHeroCopyCanReveal().then(() => {
      if (cancelled || !copyRef.current) return
      copy.classList.remove('is-hero-revealed')
      void copy.offsetHeight
      requestAnimationFrame(() => {
        if (cancelled || !copyRef.current) return
        copy.classList.add('is-hero-revealed')

        const onEnd = (event: AnimationEvent) => {
          if (event.target !== copy) return
          copy.removeEventListener('animationend', onEnd)
          window.clearTimeout(fallbackId)
          unlockBody()
        }
        copy.addEventListener('animationend', onEnd)
        fallbackId = window.setTimeout(() => {
          copy.removeEventListener('animationend', onEnd)
          unlockBody()
        }, HERO_COPY_MS + 80)
      })
    })

    return () => {
      cancelled = true
      window.clearTimeout(fallbackId)
      copy.classList.remove('is-hero-revealed')
    }
  }, [reduced, project.slug])

  useViewportReveal(root, `${project.slug}-${bodyRevealReady ? 'go' : 'wait'}`, {
    enabled: !reduced && bodyRevealReady,
    // Reveal as soon as the block enters the lower viewport — not after a deep scroll.
    threshold: 0.88,
  })

  return (
    <article ref={root} className="pb-24">
      {/*
        Morph stays a full-viewport shared element; section height is content-driven on
        mobile so body copy sits in the first screen instead of after a 100dvh dead zone.
        Desktop keeps the cinematic full-height hero with copy pinned to the bottom.
      */}
      <section className="relative isolate pt-24 pb-6 md:flex md:min-h-[100dvh] md:flex-col md:justify-end md:pb-20 md:pt-24">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[100dvh] overflow-hidden">
          <ViewTransition name={sharedName} share="project-morph" default="none">
            <div data-project-hero className="absolute inset-0">
              <ProjectCover slug={project.slug} />
            </div>
          </ViewTransition>
          <div className="absolute inset-0 bg-gradient-to-t from-paper via-paper/88 to-paper/40 md:via-paper/85 md:to-paper/45" />
          <div className="absolute inset-0 bg-gradient-to-r from-paper/92 via-paper/55 to-transparent md:from-paper/90 md:via-paper/40" />
        </div>

        <div ref={copyRef} className="container-site relative z-10" data-project-hero-copy>
          <Link
            href="/work"
            transitionTypes={['nav-back']}
            className="inline-flex min-h-11 items-center gap-2 font-display text-sm text-ink/80 transition-colors hover:text-accent"
            data-cursor="magnetic"
          >
            <ArrowLeft className="size-4" weight="bold" />
            {locale === 'de' ? 'Alle Projekte' : 'All projects'}
          </Link>

          <p className="mt-4 font-display text-xs font-semibold uppercase tracking-[0.18em] text-accent md:mt-10">
            {t(project.role, locale)}
          </p>
          <h1 className="mt-2 max-w-[16ch] font-display text-[clamp(2rem,8vw,4.5rem)] font-semibold leading-[0.98] tracking-[-0.03em] text-ink md:mt-3">
            {t(project.title, locale)}
          </h1>
          <p className="mt-3 max-w-xl text-base text-ink/90 md:mt-6 md:text-xl">
            {t(project.summary, locale)}
          </p>
          <ul className="mt-4 flex flex-wrap gap-2 md:mt-8">
            {project.stack.slice(0, 5).map((tech) => (
              <li
                key={tech}
                className="rounded-[var(--radius)] border border-line/80 bg-paper/50 px-2.5 py-1 font-display text-xs text-ink/85 backdrop-blur-sm"
              >
                {tech}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="container-site relative z-10 mt-5 md:mt-16">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-12">
          <div data-case-reveal>
            <p className="max-w-2xl text-lg leading-relaxed text-ink/90">
              {t(project.body, locale)}
            </p>
            <ul className="mt-6 space-y-3 md:mt-8">
              {project.highlights.map((item) => (
                <li
                  key={item.de}
                  className="border-l-2 border-accent/70 pl-4 text-ink/90"
                  data-case-reveal
                >
                  {t(item, locale)}
                </li>
              ))}
            </ul>
          </div>
          <aside data-case-reveal className="space-y-6">
            <div>
              <p className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                Stack
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {project.stack.map((tech) => (
                  <li
                    key={tech}
                    className="rounded-[var(--radius)] border border-line px-3 py-1.5 font-display text-sm text-ink"
                  >
                    {tech}
                  </li>
                ))}
              </ul>
            </div>
            {project.links.length ? (
              <div className="flex flex-wrap gap-3">
                {project.links.map((link) => (
                  <Button key={link.url} asChild variant="secondary">
                    <a href={link.url} target="_blank" rel="noopener noreferrer">
                      {t(link.label, locale)}
                    </a>
                  </Button>
                ))}
              </div>
            ) : null}
          </aside>
        </div>
      </div>

      {sceneId ? (
        <div
          data-case-reveal
          className="relative mt-14 aspect-[21/9] overflow-hidden rounded-[var(--radius)] border border-line/60 bg-paper-elevated/40 md:mt-20"
        >
          <ProjectExperience sceneId={sceneId} className="absolute inset-0 h-full w-full" />
        </div>
      ) : null}
    </article>
  )
}
