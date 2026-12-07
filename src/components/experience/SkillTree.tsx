'use client'

import type { aboutPage } from '@/content/pages'
import { type Locale, t } from '@/content/types'

type About = typeof aboutPage

type Props = {
  locale: Locale
  title: About['skillTreeTitle']
  root: About['skillTreeRoot']
  branches: About['skillTree']
  className?: string
}

/**
 * CV skill tree — same skills as the marquee, structured as trunk → branches → leaves.
 */
export function SkillTree({ locale, title, root, branches, className }: Props) {
  return (
    <div className={className} data-skill-tree>
      <h3 className="font-display text-2xl font-semibold text-ink">{t(title, locale)}</h3>
      <p className="mt-2 max-w-xl text-sm text-ink/80">
        {locale === 'de'
          ? 'Dieselbe Technologie wie im Marquee, als Lebenslauf-Struktur.'
          : 'The same technology as the marquee, structured for the CV.'}
      </p>

      <div className="skill-tree mt-8">
        <div className="skill-tree__root" data-reveal>
          <span className="skill-tree__root-label">{t(root, locale)}</span>
        </div>

        <ul className="skill-tree__branches">
          {branches.map((branch) => (
            <li key={branch.label.en} className="skill-tree__branch" data-reveal>
              <div className="skill-tree__branch-head">
                <span className="skill-tree__node" aria-hidden />
                <h4 className="skill-tree__branch-label">{t(branch.label, locale)}</h4>
              </div>
              <ul className="skill-tree__leaves">
                {branch.items.map((skill) => (
                  <li key={skill} className="skill-tree__leaf">
                    <span className="skill-tree__leaf-mark" aria-hidden />
                    <span className="skill-tree__leaf-label">{skill}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
