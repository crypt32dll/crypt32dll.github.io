'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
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
 * Continuous scroll director — Lenis + ScrollTrigger.
 * GSAP best practices: transform/autoAlpha, timelines, batch, matchMedia, cleanup.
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

      const coarse = window.matchMedia('(pointer: coarse)').matches
      let lenis: Lenis | null = null
      let ticker: ((time: number) => void) | null = null
      let removeNativeScroll: (() => void) | null = null
      let refreshTimer = 0

      if (!coarse) {
        lenis = new Lenis({
          smoothWheel: true,
          touchMultiplier: 1.2,
          lerp: 0.12,
          wheelMultiplier: 1,
        })

        lenis.on('scroll', () => {
          ScrollTrigger.update()
          const v = (lenis as unknown as { velocity: number }).velocity ?? 0
          setScrollVelocity(clampScrollVelocity(v))
        })

        // Lenis + GSAP: disable lagSmoothing so scroll and tweens stay in sync
        ticker = (time: number) => {
          lenis?.raf(time * 1000)
        }
        gsap.ticker.add(ticker)
        gsap.ticker.lagSmoothing(0)
        document.documentElement.classList.add('lenis', 'lenis-smooth')
      } else {
        let lastY = window.scrollY
        let lastT = performance.now()
        const onScroll = () => {
          ScrollTrigger.update()
          const now = performance.now()
          const dy = window.scrollY - lastY
          const dt = Math.max(1, now - lastT)
          lastY = window.scrollY
          lastT = now
          setScrollVelocity(clampScrollVelocity((dy / dt) * 16))
        }
        window.addEventListener('scroll', onScroll, { passive: true })
        removeNativeScroll = () => window.removeEventListener('scroll', onScroll)
      }

      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        // Slightly softer scrub = less mid-scroll work fighting WebGL
        scrub: 0.85,
        onUpdate: (self) => {
          setScrollProgress(self.progress)
        },
      })

      const manifestoLine = el.querySelector<HTMLElement>('[data-manifesto-line]')
      if (manifestoLine) {
        gsap.fromTo(
          manifestoLine,
          { autoAlpha: 0.2, y: 48 },
          {
            autoAlpha: 1,
            y: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: manifestoLine,
              start: 'clamp(top 88%)',
              end: 'clamp(top 40%)',
              scrub: 0.7,
            },
          },
        )
      }

      // Responsive parallax — matchMedia refreshes on breakpoint change
      const mm = gsap.matchMedia()
      mm.add('(min-width: 769px)', () => {
        el.querySelectorAll<HTMLElement>('[data-parallax-depth]').forEach((node) => {
          const depth = Number(node.dataset.parallaxDepth) || 0.1
          const travel = Math.min(100, Math.max(28, depth * 420))
          gsap.fromTo(
            node,
            { y: travel * 0.4 },
            {
              y: -travel * 0.5,
              ease: 'none',
              scrollTrigger: {
                trigger: node,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.7,
              },
            },
          )
        })
      })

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
          onUpdate: (self) => {
            setActiveChapter(def.id, self.progress)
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

          // One timeline — sequenced entrance, fewer competing tweens
          const hero = gsap.timeline({ defaults: { ease: 'power4.out' } })
          hero
            .from(reveals, { autoAlpha: 0, y: 28, duration: 1, stagger: 0.08 }, 0.55)
            .to(clips, { clipPath: 'inset(0 0 0% 0)', duration: 1.15, ease: 'expo.out' }, 0.6)

          if (words.length) {
            hero.from(words, { yPercent: 115, duration: 1.1, stagger: 0.045 }, 0.63)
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
                duration: 1.45,
                stagger: 0.1,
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
              1.05,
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
                duration: 0.95,
                stagger: 0.045,
                ease: 'power4.out',
                overwrite: 'auto',
              })
            },
          })
        })

        gsap.set(reveals, { autoAlpha: 0, y: 40 })
        ScrollTrigger.batch(reveals, {
          start: 'top 86%',
          once: true,
          interval: 0.16,
          batchMax: 4,
          onEnter: (batch) => {
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              duration: 0.85,
              stagger: 0.05,
              ease: 'power3.out',
              overwrite: 'auto',
            })
          },
        })

        const cards = gsap.utils.toArray<HTMLElement>('[data-reveal-clip]', chapter)
        if (cards.length) {
          gsap.set(cards, { autoAlpha: 0, y: 36 })
          ScrollTrigger.batch(cards, {
            start: 'top 88%',
            once: true,
            interval: 0.16,
            batchMax: 4,
            onEnter: (batch) => {
              gsap.to(batch, {
                autoAlpha: 1,
                y: 0,
                duration: 0.85,
                stagger: 0.05,
                ease: 'power3.out',
                overwrite: 'auto',
              })
            },
          })
        }
      })

      // Debounced refresh — only after layout settles
      const onResize = () => {
        window.clearTimeout(refreshTimer)
        refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 180)
      }
      window.addEventListener('resize', onResize, { passive: true })
      requestAnimationFrame(() => ScrollTrigger.refresh())

      return () => {
        window.clearTimeout(refreshTimer)
        window.removeEventListener('resize', onResize)
        mm.revert()
        if (ticker) gsap.ticker.remove(ticker)
        gsap.ticker.lagSmoothing(500, 33)
        document.documentElement.classList.remove('lenis', 'lenis-smooth')
        lenis?.destroy()
        removeNativeScroll?.()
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
