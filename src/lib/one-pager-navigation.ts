import type { LocalizedString } from '@/content/types'

export type SectionId = 'hero' | 'skills' | 'work' | 'about' | 'contact'

export type SectionDef = {
  id: SectionId
  label: LocalizedString
  /** Primary header / mobile nav */
  inHeader: boolean
  /** Side progress dots */
  inProgress: boolean
}

/**
 * Canonical one-pager section registry.
 * Contact is progress-only (CTA block), not header.
 */
export const sections: readonly SectionDef[] = [
  {
    id: 'hero',
    label: { de: 'Start', en: 'Home' },
    inHeader: false,
    inProgress: true,
  },
  {
    id: 'skills',
    label: { de: 'Stack', en: 'Stack' },
    inHeader: true,
    inProgress: true,
  },
  {
    id: 'work',
    label: { de: 'Systems', en: 'Systems' },
    inHeader: true,
    inProgress: true,
  },
  {
    id: 'about',
    label: { de: 'Über mich', en: 'About' },
    inHeader: true,
    inProgress: true,
  },
  {
    id: 'contact',
    label: { de: 'Kontakt', en: 'Contact' },
    inHeader: false,
    inProgress: true,
  },
] as const

export const SECTION_IDS = sections.map((s) => s.id) as SectionId[]

export const headerNavItems = sections.filter((s) => s.inHeader)

export const progressSections = sections.filter((s) => s.inProgress)

/** Set before client-navigating home so hash survives View Transitions. */
export const HOME_SECTION_STORAGE_KEY = 'home-section'

export function homeHashHref(locale: string, id: SectionId): string {
  return `/${locale}/#${id}`
}

export function scrollToSection(id: SectionId, behavior: ScrollBehavior = 'smooth'): void {
  document.getElementById(id)?.scrollIntoView({ behavior })
}

/** Resolve pending home section from sessionStorage and/or location hash. */
export function consumeHomeSectionTarget(): SectionId | null {
  let fromStorage: string | null = null
  try {
    fromStorage = sessionStorage.getItem(HOME_SECTION_STORAGE_KEY)
    if (fromStorage) sessionStorage.removeItem(HOME_SECTION_STORAGE_KEY)
  } catch {
    // private mode
  }
  const fromHash = typeof window !== 'undefined' ? window.location.hash.replace('#', '') : ''
  const raw = fromStorage || fromHash
  if (!raw) return null
  return (SECTION_IDS as string[]).includes(raw) ? (raw as SectionId) : null
}
