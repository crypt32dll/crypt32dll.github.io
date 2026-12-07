'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { unlockAudio } from '@/components/experience/AudioBus'
import { usePreferences } from '@/components/layout/PreferencesProvider'
import { Button } from '@/components/ui/Button'
import {
  AUDIO_NOTICE_STORAGE_KEY,
  AUDIO_STORAGE_KEY,
  MOTION_NOTICE_STORAGE_KEY,
} from '@/lib/preferences'

/**
 * Browsers (especially mobile) block autoplay with sound until a user gesture.
 * Ask once on first visit; persist the choice via pref-audio-muted.
 */
export function AudioOptInNotice() {
  const t = useTranslations('Preferences')
  const { setAudioMutedPreference, audioMuted } = usePreferences()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    let intervalId = 0

    const markSeenQuietly = () => {
      try {
        localStorage.setItem(AUDIO_NOTICE_STORAGE_KEY, '1')
      } catch {
        // ignore
      }
    }

    const shouldPrompt = (): 'done' | 'wait' | 'show' => {
      try {
        if (localStorage.getItem(AUDIO_NOTICE_STORAGE_KEY) === '1') return 'done'
        // Returning visitors who already unmuted under the old default — don't nag.
        if (localStorage.getItem(AUDIO_STORAGE_KEY) === 'false') {
          markSeenQuietly()
          return 'done'
        }
        // Wait until the motion notice is dismissed (or auto-marked).
        if (localStorage.getItem(MOTION_NOTICE_STORAGE_KEY) !== '1') return 'wait'
        return 'show'
      } catch {
        return 'done'
      }
    }

    const tryOpen = () => {
      if (cancelled) return true
      const state = shouldPrompt()
      if (state === 'done') return true
      if (state === 'wait') return false
      setOpen(true)
      return true
    }

    const startId = window.setTimeout(() => {
      if (tryOpen()) return
      intervalId = window.setInterval(() => {
        if (tryOpen()) window.clearInterval(intervalId)
      }, 400)
    }, 1100)

    // Failsafe if the motion notice never resolves.
    const failsafeId = window.setTimeout(() => {
      if (cancelled) return
      const state = shouldPrompt()
      if (state === 'done') return
      setOpen(true)
    }, 10000)

    return () => {
      cancelled = true
      window.clearTimeout(startId)
      window.clearTimeout(failsafeId)
      window.clearInterval(intervalId)
    }
  }, [])

  const dismiss = () => {
    try {
      localStorage.setItem(AUDIO_NOTICE_STORAGE_KEY, '1')
    } catch {
      // ignore quota / private mode
    }
    setOpen(false)
  }

  const enableSound = () => {
    setAudioMutedPreference(false)
    void unlockAudio()
    dismiss()
  }

  const keepMuted = () => {
    setAudioMutedPreference(true)
    dismiss()
  }

  if (!open || !audioMuted) return null

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="audio-notice-title"
      aria-describedby="audio-notice-body"
      className="motion-notice-enter fixed inset-x-4 bottom-4 z-[80] mx-auto max-w-md border border-accent/50 bg-paper/95 p-4 text-ink shadow-[0_18px_50px_rgba(0,0,0,0.35)] backdrop-blur-md md:inset-x-auto md:bottom-6 md:right-6 md:left-auto"
    >
      <p
        id="audio-notice-title"
        className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-accent"
      >
        {t('audioNoticeTitle')}
      </p>
      <p id="audio-notice-body" className="mt-2 text-sm leading-relaxed text-ink/90">
        {t('audioNoticeBody')}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={enableSound}>
          {t('audioNoticeEnable')}
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={keepMuted}>
          {t('audioNoticeMute')}
        </Button>
      </div>
    </div>
  )
}
