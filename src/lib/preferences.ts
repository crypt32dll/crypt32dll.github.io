export type ThemePreference = 'light' | 'dark'
export type MotionPreference = 'system' | 'reduce' | 'full'

export const THEME_STORAGE_KEY = 'pref-theme'
export const MOTION_STORAGE_KEY = 'pref-motion'
export const AUDIO_STORAGE_KEY = 'pref-audio-muted'
export const MOTION_NOTICE_STORAGE_KEY = 'pref-motion-notice-seen'
/** First-visit audio opt-in (browsers block unmuted autoplay without a gesture). */
export const AUDIO_NOTICE_STORAGE_KEY = 'pref-audio-notice-seen'

export const THEME_ORDER: ThemePreference[] = ['light', 'dark']

export function isThemePreference(value: string | null): value is ThemePreference {
  return value === 'light' || value === 'dark'
}

export function isMotionPreference(value: string | null): value is MotionPreference {
  return value === 'system' || value === 'reduce' || value === 'full'
}

export function resolveTheme(preference: ThemePreference, _systemDark = false): 'light' | 'dark' {
  return preference
}

/**
 * Migrate legacy `system` (and unknown) values to an explicit light/dark preference.
 */
export function normalizeThemePreference(
  value: string | null,
  systemDark: boolean,
): ThemePreference {
  if (value === 'light' || value === 'dark') return value
  if (value === 'system') return systemDark ? 'dark' : 'light'
  return 'dark'
}

/**
 * Reduced motion only when the user explicitly chose `reduce`, or when
 * preference is still `system` and the OS asks for it. Default site preference is `full`.
 */
export function resolveReducedMotion(
  preference: MotionPreference,
  systemReduce: boolean,
  _coarsePointer = false,
): boolean {
  if (preference === 'reduce') return true
  if (preference === 'full') return false
  return systemReduce
}

export function nextTheme(current: ThemePreference): ThemePreference {
  return current === 'light' ? 'dark' : 'light'
}

export function nextMotionPreference(
  current: MotionPreference,
  systemReduce: boolean,
  coarsePointer = false,
): MotionPreference {
  const reduced = resolveReducedMotion(current, systemReduce, coarsePointer)
  if (reduced) {
    // Always explicit full so mobile `system` (treated as reduce) can escape to animation
    return 'full'
  }
  return 'reduce'
}

export function applyDocumentPreferences(
  resolvedTheme: 'light' | 'dark',
  motionPreference: MotionPreference,
  systemReduce: boolean,
  coarsePointer = false,
): void {
  const root = document.documentElement
  root.classList.toggle('dark', resolvedTheme === 'dark')
  root.style.colorScheme = resolvedTheme
  root.dataset.theme = resolvedTheme === 'dark' ? 'void' : 'day'
  delete root.dataset.quality

  if (motionPreference === 'full') {
    root.dataset.reduceMotion = 'false'
  } else if (resolveReducedMotion(motionPreference, systemReduce, coarsePointer)) {
    root.dataset.reduceMotion = 'true'
  } else {
    delete root.dataset.reduceMotion
  }
}

export const preferencesBootstrapScript = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}')||'dark';var root=document.documentElement;var sysDark=window.matchMedia('(prefers-color-scheme: dark)').matches;if(t==='system')t=sysDark?'dark':'light';if(t!=='light'&&t!=='dark')t='dark';var dark=t==='dark';root.classList.toggle('dark',dark);root.dataset.theme=dark?'void':'day';root.style.colorScheme=dark?'dark':'light';try{localStorage.setItem('${THEME_STORAGE_KEY}',t)}catch(_w){}var m=localStorage.getItem('${MOTION_STORAGE_KEY}');if(m!=='reduce'&&m!=='full')m='full';if(m==='full')root.dataset.reduceMotion='false';else root.dataset.reduceMotion='true';try{localStorage.setItem('${MOTION_STORAGE_KEY}',m)}catch(_m){}try{localStorage.removeItem('pref-quality')}catch(_e){};delete root.dataset.quality;}catch(e){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';document.documentElement.dataset.reduceMotion='false';}})();`
