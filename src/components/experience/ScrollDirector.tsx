'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { type RefObject, useEffect, useState } from 'react'
import { isCoarsePointer, orientationToPointer } from '@/lib/device-orientation'
import {
  CHAPTER_SCRIPT,
  type ChapterId,
  setActiveChapter,
  setPointer,
  setScrollProgress,
  setScrollVelocity,
  setSmoothProgress,
} from '@/lib/experience-state'
import { progressSections, type SectionId, scrollToSection } from '@/lib/one-pager-navigation'
import {
  clampScrollVelocity,
  readDocumentProgress,
  splitHeadlineWords,
} from '@/lib/scroll/adapters'
import { useReducedMotion } from '@/lib/use-reduced-motion'

gsap.registerPlugin(ScrollTrigger, useGSAP)

type Props = {
  root: RefObject<HTMLElement | null>
  enabled: boolean
}

/**
 * Native-scroll director — no Lenis (it fought desktop scroll FPS).
 * GSAP: once reveals only; no scrub/parallax mid-scroll work.
 */
export function ScrollDirector({ root, enabled }: Props) {
  const reduced = useReducedMotion()
  const [active, setActive] = useState<SectionId>('hero')

  useEffect(() => {
    if (reduced) {
      setPointer(0, 0)
      return
    }

    const coarse = isCoarsePointer()

    if (coarse) {
      const onOrient = (event: DeviceOrientationEvent) => {
        const next = orientationToPointer(event.beta, event.gamma)
        if (!next) return
        setPointer(next.x, next.y)
      }
      window.addEventListener('deviceorientation', onOrient)
      return () => {
        window.removeEventListener('deviceorientation', onOrient)
        setPointer(0, 0)
      }
    }

    let raf = 0
    let pendingX = 0
    let pendingY = 0
    const flush = () => {
      raf = 0
      setPointer(pendingX, pendingY)
    }
    const onPointer = (event: PointerEvent) => {
      pendingX = (event.clientX / window.innerWidth) * 2 - 1
      pendingY = -((event.clientY / window.innerHeight) * 2 - 1)
      if (!raf) raf = requestAnimationFrame(flush)
    }
    window.addEventListener('pointermove', onPointer, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointer)
    }
  }, [reduced])

  useGSAP(
    () => {
      const el = root.current
      if (!el || !enabled) return

      const chapters = gsap.utils.toArray<HTMLElement>('[data-chapter]', el)

      if (reduced) {
        gsap.set(el.querySelectorAll('[data-reveal], [data-reveal-clip]'), {
          clearProps: 'all',
        })
        el.querySelectorAll<HTMLElement>('[data-metric-value]').forEach((node) => {
          const target = Number(node.dataset.metricTarget) || 0
          node.textContent = String(target)
        })

        const syncProgress = () => {
          const p = readDocumentProgress(
            window.scrollY,
            document.documentElement.scrollHeight,
            window.innerHeight,
          )
          setScrollProgress(p)
          setSmoothProgress(p)
          setScrollVelocity(0)
        }
        syncProgress()
        window.addEventListener('scroll', syncProgress, { passive: true })

        const observers: IntersectionObserver[] = []
        chapters.forEach((chapter) => {
          const id = (chapter.dataset.chapter ?? 'hero') as ChapterId
          const io = new IntersectionObserver(
            ([entry]) => {
              if (entry?.isIntersecting) {
                setActive(id as SectionId)
                setActiveChapter(id)
              }
            },
            { rootMargin: '-40% 0px -40% 0px', threshold: 0 },
          )
          io.observe(chapter)
          observers.push(io)
        })

        return () => {
          window.removeEventListener('scroll', syncProgress)
          for (const io of observers) io.disconnect()
        }
      }

      let refreshTimer = 0
      let lastY = window.scrollY
      let lastT = performance.now()

      const syncScroll = () => {
        const p = readDocumentProgress(
          window.scrollY,
          document.documentElement.scrollHeight,
          window.innerHeight,
        )
        setScrollProgress(p)
        // Demand WebGL: snap smooth to progress (no lerp backlog between frames)
        setSmoothProgress(p)

        const now = performance.now()
        const dy = window.scrollY - lastY
        const dt = Math.max(1, now - lastT)
        lastY = window.scrollY
        lastT = now
        setScrollVelocity(clampScrollVelocity((dy / dt) * 16))
      }
      syncScroll()
      window.addEventListener('scroll', syncScroll, { passive: true })

      const manifestoLine = el.querySelector<HTMLElement>('[data-manifesto-line]')
      if (manifestoLine) {
        gsap.from(manifestoLine, {
          autoAlpha: 0.25,
          y: 36,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: manifestoLine,
            start: 'top 88%',
            once: true,
          },
        })
      }

      for (const def of CHAPTER_SCRIPT) {
        const chapter = el.querySelector<HTMLElement>(`[data-chapter="${def.id}"]`)
        if (!chapter) continue

        ScrollTrigger.create({
          trigger: chapter,
          start: 'top center',
          end: 'bottom center',
          onEnter: () => {
            setActive(def.id as SectionId)
            setActiveChapter(def.id)
          },
          onEnterBack: () => {
            setActive(def.id as SectionId)
            setActiveChapter(def.id)
          },
        })
      }

      chapters.forEach((chapter) => {
        const reveals = gsap.utils.toArray<HTMLElement>('[data-reveal]', chapter)
        if (!reveals.length) return

        if (chapter.dataset.chapter === 'hero') {
          const headline = chapter.querySelector<HTMLElement>('[data-split-headline]')
          const words = headline ? splitHeadlineWords(headline) : []
          const clips = chapter.querySelectorAll('.hero-clip')
          const metrics = gsap.utils.toArray<HTMLElement>('[data-metric-value]', chapter)

          gsap.set(clips, { clipPath: 'inset(0 0 100% 0)' })

          const hero = gsap.timeline({ defaults: { ease: 'power4.out' } })
          hero
            .from(reveals, { autoAlpha: 0, y: 28, duration: 0.85, stagger: 0.06 }, 0.4)
            .to(clips, { clipPath: 'inset(0 0 0% 0)', duration: 1, ease: 'expo.out' }, 0.45)

          if (words.length) {
            hero.from(words, { yPercent: 115, duration: 0.95, stagger: 0.04 }, 0.48)
          }

          if (metrics.length) {
            const counters = metrics.map((node) => ({
              node,
              target: Number(node.dataset.metricTarget) || 0,
              v: 0,
            }))
            hero.to(
              counters,
              {
                v: 1,
                duration: 1.2,
                stagger: 0.08,
                ease: 'power3.out',
                onUpdate() {
                  for (const c of counters) {
                    c.node.textContent = String(Math.round(c.v * c.target))
                  }
                },
                onComplete() {
                  for (const c of counters) {
                    c.node.textContent = String(c.target)
                  }
                },
              },
              0.9,
            )
          }
          return
        }

        const headlines = gsap.utils.toArray<HTMLElement>('[data-split-headline]', chapter)
        headlines.forEach((h) => {
          const words = splitHeadlineWords(h)
          if (!words.length) return
          gsap.set(words, { yPercent: 115 })
          ScrollTrigger.create({
            trigger: h,
            start: 'top 84%',
            once: true,
            onEnter: () => {
              gsap.to(words, {
                yPercent: 0,
                duration: 0.8,
                stagger: 0.035,
                ease: 'power4.out',
                overwrite: 'auto',
              })
            },
          })
        })

        gsap.set(reveals, { autoAlpha: 0, y: 32 })
        ScrollTrigger.batch(reveals, {
          start: 'top 88%',
          once: true,
          interval: 0.2,
          batchMax: 3,
          onEnter: (batch) => {
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              duration: 0.7,
              stagger: 0.04,
              ease: 'power3.out',
              overwrite: 'auto',
            })
          },
        })

        const cards = gsap.utils.toArray<HTMLElement>('[data-reveal-clip]', chapter)
        if (cards.length) {
          gsap.set(cards, { autoAlpha: 0, y: 28 })
          ScrollTrigger.batch(cards, {
            start: 'top 90%',
            once: true,
            interval: 0.2,
            batchMax: 3,
            onEnter: (batch) => {
              gsap.to(batch, {
                autoAlpha: 1,
                y: 0,
                duration: 0.7,
                stagger: 0.04,
                ease: 'power3.out',
                overwrite: 'auto',
              })
            },
          })
        }
      })

      const onResize = () => {
        window.clearTimeout(refreshTimer)
        refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 220)
      }
      window.addEventListener('resize', onResize, { passive: true })
      requestAnimationFrame(() => ScrollTrigger.refresh())

      return () => {
        window.clearTimeout(refreshTimer)
        window.removeEventListener('resize', onResize)
        window.removeEventListener('scroll', syncScroll)
        ScrollTrigger.getAll().forEach((trigger) => {
          trigger.kill()
        })
      }
    },
    { scope: root, dependencies: [reduced, enabled], revertOnUpdate: true },
  )

  return (
    <nav className="section-progress" aria-label="Sections">
      {progressSections.map((section) => (
        <a
          key={section.id}
          href={`#${section.id}`}
          aria-current={active === section.id ? 'true' : undefined}
          onClick={(event) => {
            event.preventDefault()
            scrollToSection(section.id)
          }}
        >
          <span className="sr-only">{section.id}</span>
        </a>
      ))}
    </nav>
  )
}
