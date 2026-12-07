'use client'

import {
  Moon,
  SpeakerHigh,
  SpeakerSlash,
  Sun,
  WaveformSlash,
  WaveSine,
} from '@phosphor-icons/react'
import { useTranslations } from 'next-intl'
import { usePreferences } from '@/components/layout/PreferencesProvider'
import { cn } from '@/lib/utils'

const controlClass =
  'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[var(--radius)] border border-transparent bg-paper-elevated/80 text-ink-muted transition-[color,border-color,background-color] duration-200 hover:border-line hover:text-ink'

export function PreferenceControls() {
  const t = useTranslations('Preferences')
  const {
    themePreference,
    cycleTheme,
    reducedMotion,
    toggleReducedMotion,
    audioMuted,
    toggleAudioMuted,
  } = usePreferences()

  const themeLabel = themePreference === 'light' ? t('themeLight') : t('themeDark')
  const ThemeIcon = themePreference === 'light' ? Sun : Moon

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className={cn(
          controlClass,
          themePreference === 'dark' && 'border-accent/70 bg-accent/10 text-accent',
        )}
        aria-label={`${t('theme')}: ${themeLabel}. ${t('themeToggle')}`}
        aria-pressed={themePreference === 'dark'}
        title={themeLabel}
        onClick={cycleTheme}
      >
        <ThemeIcon className="size-4" weight="bold" aria-hidden />
      </button>

      <button
        type="button"
        className={cn(controlClass, !reducedMotion && 'border-accent/70 bg-accent/10 text-accent')}
        aria-label={reducedMotion ? t('motionOn') : t('motionOff')}
        aria-pressed={!reducedMotion}
        title={reducedMotion ? t('motionOn') : t('motionOff')}
        onClick={toggleReducedMotion}
      >
        {reducedMotion ? (
          <WaveformSlash className="size-4" weight="bold" aria-hidden />
        ) : (
          <WaveSine className="size-4" weight="bold" aria-hidden />
        )}
      </button>

      <button
        type="button"
        className={cn(controlClass, !audioMuted && 'border-accent/70 bg-accent/10 text-accent')}
        aria-label={audioMuted ? t('audioOn') : t('audioOff')}
        aria-pressed={!audioMuted}
        title={audioMuted ? t('audioOn') : t('audioOff')}
        onClick={toggleAudioMuted}
      >
        {audioMuted ? (
          <SpeakerSlash className="size-4" weight="bold" aria-hidden />
        ) : (
          <SpeakerHigh className="size-4" weight="bold" aria-hidden />
        )}
      </button>
    </div>
  )
}
