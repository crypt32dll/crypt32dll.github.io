'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { usePreferences } from '@/components/layout/PreferencesProvider'
import { Button } from '@/components/ui/Button'
import { MOTION_NOTICE_STORAGE_KEY } from '@/lib/preferences'

export function MotionPerformanceNotice() {
  const t = useTranslations('Preferences')
  const { setMotionPreference, reducedMotion } = usePreferences()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    try {
      if (localStorage.getItem(MOTION_NOTICE_STORAGE_KEY) === '1') return
    } catch {
      return
    }
    // Already on reduced motion — nothing to ask; free the audio notice queue.
    if (reducedMotion) {
      try {
        localStorage.setItem(MOTION_NOTICE_STORAGE_KEY, '1')
      } catch {
        // ignore
      }
      return
    }
    const id = window.setTimeout(() => setOpen(true), 900)
    return () => window.clearTimeout(id)
  }, [reducedMotion])

  const dismiss = () => {
    try {
      localStorage.setItem(MOTION_NOTICE_STORAGE_KEY, '1')
    } catch {
      // ignore quota / private mode
    }
    setOpen(false)
  }

  const reduceMotion = () => {
    setMotionPreference('reduce')
    dismiss()
  }

  const keepMotion = () => {
    setMotionPreference('full')
    dismiss()
  }

  if (!open || reducedMotion) return null

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="motion-notice-title"
      aria-describedby="motion-notice-body"
      className="motion-notice-enter fixed inset-x-4 bottom-4 z-[80] mx-auto max-w-md border border-line bg-paper-elevated p-4 text-ink md:inset-x-auto md:bottom-6 md:right-6 md:left-auto"
    >
      <p id="motion-notice-title" className="text-sm font-medium text-accent">
        {t('motionNoticeTitle')}
      </p>
      <p id="motion-notice-body" className="mt-2 text-sm leading-relaxed text-ink/90">
        {t('motionNoticeBody')}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={reduceMotion}>
          {t('motionNoticeReduce')}
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={keepMotion}>
          {t('motionNoticeKeep')}
        </Button>
      </div>
    </div>
  )
}
