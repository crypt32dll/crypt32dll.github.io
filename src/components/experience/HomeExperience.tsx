'use client'

import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import { IntroLoader } from '@/components/experience/IntroLoader'
import { Magnetic } from '@/components/experience/Magnetic'
import { SkillTree } from '@/components/experience/SkillTree'
import { AboutPortrait } from '@/components/layout/AboutPortrait'
import { WorkCarousel } from '@/components/projects/WorkCarousel'
import { Button } from '@/components/ui/Button'
import type { aboutPage, homepage as homepageContent } from '@/content/pages'
import type { Project } from '@/content/projects'
import { site } from '@/content/site'
import { type Locale, t } from '@/content/types'
import { consumeHomeSectionTarget, scrollToSection } from '@/lib/one-pager-navigation'
import { useReducedMotion } from '@/lib/use-reduced-motion'

const ExperienceCanvas = dynamic(
  () =>
    import('@/components/experience/ExperienceCanvas').then((m) => ({
      default: m.ExperienceCanvas,
    })),
  { ssr: false },
)

const ScrollDirector = dynamic(
  () =>
    import('@/components/experience/ScrollDirector').then((m) => ({
      default: m.ScrollDirector,
    })),
  { ssr: false },
)

type Homepage = typeof homepageContent
type About = typeof aboutPage

type Props = {
  locale: Locale
  homepage: Homepage
  about: About
  projects: Project[]
}

export function HomeExperience({ locale, homepage, about, projects }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [unveiled, setUnveiled] = useState(false)
  const onLoaderDone = useCallback(() => setUnveiled(true), [])
  const reduced = useReducedMotion()
  const { hero } = homepage
  // Short strip for CSS marquee; reduced motion shows the full skill stack once.
  const marqueeItems = reduced ? about.stack : [...about.marqueeStack, ...about.marqueeStack]

  useEffect(() => {
    if (!unveiled) return
    const target = consumeHomeSectionTarget()
    if (!target) return

    let attempts = 0
    let raf = 0
    let timeoutId = 0
    const tryScroll = () => {
      const el = document.getElementById(target)
      if (el) {
        scrollToSection(target, 'smooth')
        if (window.location.hash !== `#${target}`) {
          history.replaceState(null, '', `#${target}`)
        }
        return
      }
      attempts += 1
      if (attempts < 12) raf = requestAnimationFrame(tryScroll)
    }
    timeoutId = window.setTimeout(() => {
      raf = requestAnimationFrame(tryScroll)
    }, 80)

    return () => {
      window.clearTimeout(timeoutId)
      cancelAnimationFrame(raf)
    }
  }, [unveiled])

  return (
    <div ref={root} className="relative">
      <ExperienceCanvas />
      <IntroLoader locale={locale} onComplete={onLoaderDone} />
      {unveiled ? <ScrollDirector root={root} enabled /> : null}

      <section
        id="hero"
        data-chapter="hero"
        className="relative z-10 flex min-h-[100dvh] flex-col justify-end pb-16 pt-28 md:justify-center md:pb-24"
      >
        <div className="container-site copy-over-stage">
          <p
            data-reveal
            className="font-display text-base font-medium tracking-[-0.01em] text-accent md:text-lg"
          >
            {hero.brand}
          </p>
          <div className="hero-clip mt-5 md:mt-7">
            <h1
              data-reveal
              data-split-headline
              className="max-w-[16ch] font-display text-[clamp(2.85rem,8.4vw,6.1rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink"
            >
              {t(hero.headline, locale)}
            </h1>
          </div>
          <p data-reveal className="mt-7 max-w-xl text-lg text-ink md:mt-9 md:text-xl">
            {t(hero.subline, locale)}
          </p>
          <div data-reveal className="mt-10 flex flex-wrap items-center gap-3 md:mt-12">
            <Magnetic>
              <Button asChild>
                <a href="#work" data-cursor="magnetic">
                  {t(hero.primaryCta, locale)}
                  <ArrowRight weight="bold" className="size-4" aria-hidden />
                </a>
              </Button>
            </Magnetic>
            <Magnetic strength={0.28}>
              <Button asChild variant="secondary">
                <a
                  href={site.social.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="magnetic"
                >
                  {t(hero.secondaryCta, locale)}
                  <ArrowUpRight weight="bold" className="size-4" aria-hidden />
                </a>
              </Button>
            </Magnetic>
          </div>

          <ul
            data-reveal
            className="mt-14 grid max-w-xl grid-cols-2 gap-4 pt-2 md:mt-16 md:gap-8"
            aria-label={locale === 'de' ? 'Kennzahlen' : 'Key metrics'}
          >
            {homepage.metrics.map((metric) => (
              <li key={metric.label.de} className="min-w-0">
                <p className="font-display text-[clamp(1.75rem,4.5vw,3rem)] font-semibold leading-none tracking-[-0.04em] text-ink">
                  <span
                    data-metric-value
                    data-metric-target={metric.value}
                    data-metric-suffix={metric.suffix}
                  >
                    0
                  </span>
                  <span aria-hidden>{metric.suffix}</span>
                </p>
                <p className="mt-2 text-xs text-ink/90 md:text-sm">{t(metric.label, locale)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="manifesto"
        data-manifesto
        className="relative z-10 py-[var(--space-section)]"
        aria-label={locale === 'de' ? 'Manifest' : 'Manifesto'}
      >
        <div className="container-site copy-over-stage">
          <p
            data-manifesto-line
            className="max-w-[18ch] font-display text-[clamp(2.2rem,6vw,4.5rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-ink"
          >
            {t(homepage.manifesto, locale)}
          </p>
        </div>
      </section>

      <section
        id="skills"
        data-chapter="skills"
        className="section-cv relative z-10 py-[var(--space-section)]"
      >
        <div className="container-site copy-over-stage">
          <div data-reveal className="max-w-2xl">
            <p className="text-sm text-ink/85">{t(homepage.skillsTitle, locale)}</p>
            <h2
              data-split-headline
              className="mt-3 font-display text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.05] text-ink"
            >
              {t(homepage.skillsIntro, locale)}
            </h2>
          </div>
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {homepage.skills.map((skill, index) => (
              <li
                key={skill.title.de}
                data-reveal-clip
                className="read-panel flex min-h-[13.5rem] flex-col p-5 md:p-6"
              >
                <span className="font-display text-sm text-accent">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold text-ink">
                  {t(skill.title, locale)}
                </h3>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-ink">
                  {t(skill.body, locale)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        className={`relative z-10 py-6 ${reduced ? '' : 'overflow-hidden'}`}
        aria-hidden={reduced ? undefined : true}
        aria-label={
          reduced ? (locale === 'de' ? 'Technologie-Stack' : 'Technology stack') : undefined
        }
      >
        <div data-marquee className={`marquee${reduced ? ' marquee--static' : ''}`}>
          <div data-marquee-track className="marquee__track">
            {marqueeItems.map((tech, i) => (
              <span key={`${tech}-${i}`} className="marquee__item">
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section
        id="work"
        data-chapter="work"
        className="section-cv relative z-10 py-[var(--space-section)]"
      >
        <div className="container-site copy-over-stage pb-10 md:pb-14">
          <div data-reveal className="max-w-xl">
            <p className="text-sm text-ink/85">{t(homepage.workTitle, locale)}</p>
            <h2
              data-split-headline
              className="mt-3 font-display text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.05] text-ink"
            >
              {t(homepage.workIntro, locale)}
            </h2>
          </div>
        </div>
        {/* No data-reveal wrapper — GSAP autoAlpha left cards untappable on mobile. */}
        <WorkCarousel projects={projects} locale={locale} />
      </section>

      <section
        id="about"
        data-chapter="about"
        className="section-cv relative z-10 py-[var(--space-section)]"
      >
        <div className="container-site copy-over-stage">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <div data-reveal className="max-w-xl">
              <p className="text-sm text-ink/85">{site.name}</p>
              <h2
                data-split-headline
                className="mt-3 font-display text-[clamp(2rem,5vw,3.5rem)] font-semibold text-ink"
              >
                {t(about.title, locale)}
              </h2>
              <p className="mt-5 text-lg text-ink">{t(about.intro, locale)}</p>
            </div>
            <div data-reveal data-parallax-depth="0.08" className="about-portrait-frame">
              <AboutPortrait />
            </div>
          </div>

          <div data-reveal className="mt-20 max-w-3xl">
            <h3 className="font-display text-2xl font-semibold text-ink">
              {t(about.timelineTitle, locale)}
            </h3>
            <ol className="mt-8 space-y-0">
              {about.timeline.map((item) => (
                <li
                  key={item.period}
                  className="relative py-8 first:pt-0"
                  data-parallax-depth="0.14"
                >
                  <p className="text-sm text-accent">{item.period}</p>
                  <h4 className="mt-2 font-display text-xl font-semibold text-ink">
                    {t(item.title, locale)}
                  </h4>
                  {'org' in item && item.org ? (
                    <p className="mt-1 text-sm text-ink/80">{item.org}</p>
                  ) : null}
                  <p className="mt-3 max-w-2xl text-ink">{t(item.body, locale)}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-16 grid gap-10 md:grid-cols-2 md:gap-14">
            <div data-reveal className="read-panel p-6 md:p-8">
              <h3 className="font-display text-2xl font-semibold text-ink">
                {t(about.educationTitle, locale)}
              </h3>
              <ul className="mt-6 space-y-6">
                {about.education.map((item) => (
                  <li key={item.period} className="pt-1">
                    <p className="text-sm text-accent">{item.period}</p>
                    <p className="mt-2 font-display font-semibold text-ink">
                      {t(item.title, locale)}
                    </p>
                    <p className="mt-1 text-sm text-ink/80">{item.org}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div data-reveal className="read-panel p-6 md:p-8">
              <h3 className="font-display text-2xl font-semibold text-ink">
                {t(about.languagesTitle, locale)}
              </h3>
              <ul className="mt-6 space-y-4">
                {about.languages.map((lang) => (
                  <li key={lang.name.de} className="flex items-baseline justify-between pt-1">
                    <span className="font-display font-medium text-ink">
                      {t(lang.name, locale)}
                    </span>
                    <span className="text-sm text-ink/80">{lang.level}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <SkillTree
            locale={locale}
            title={about.skillTreeTitle}
            root={about.skillTreeRoot}
            branches={about.skillTree}
            className="mt-20 copy-over-stage"
          />
        </div>
      </section>

      <section
        id="contact"
        data-chapter="contact"
        className="section-cv relative z-10 py-[var(--space-section)]"
      >
        <div className="container-site copy-over-stage grid items-end gap-10 md:grid-cols-[1.35fr_0.65fr]">
          <div data-reveal>
            <p className="text-sm text-ink/85">
              {locale === 'de' ? 'Nächster Schritt' : 'Next step'}
            </p>
            <h2
              data-split-headline
              className="mt-3 max-w-[16ch] font-display text-[clamp(2.2rem,6vw,4rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-ink"
            >
              {locale === 'de'
                ? 'Architektur, die Frontends zu Plattformen macht.'
                : 'Architecture that turns frontends into platforms.'}
            </h2>
          </div>
          <div data-reveal className="flex flex-wrap gap-3 md:justify-end md:pb-2">
            <Magnetic>
              <Button asChild>
                <a
                  href={site.social.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="magnetic"
                >
                  LinkedIn
                  <ArrowUpRight weight="bold" className="size-4" aria-hidden />
                </a>
              </Button>
            </Magnetic>
            <Magnetic strength={0.28}>
              <Button asChild variant="secondary">
                <a
                  href={site.social.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="magnetic"
                >
                  GitHub
                </a>
              </Button>
            </Magnetic>
          </div>
        </div>
      </section>
    </div>
  )
}
