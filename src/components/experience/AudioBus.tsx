'use client'

import { useEffect, useRef } from 'react'
import { usePreferences } from '@/components/layout/PreferencesProvider'
import { setAmbientMutedFlag, startAmbient, stopAmbient } from '@/lib/ambient-audio'
import { experienceState, onActiveChapterChange } from '@/lib/experience-state'
import { useReducedMotion } from '@/lib/use-reduced-motion'

function getAudioContext(): AudioContext {
  const w = window as Window & {
    webkitAudioContext?: typeof AudioContext
    __portfolioAudioCtx?: AudioContext
  }
  if (!w.__portfolioAudioCtx) {
    const Ctor = window.AudioContext || w.webkitAudioContext
    if (!Ctor) throw new Error('AudioContext unavailable')
    w.__portfolioAudioCtx = new Ctor()
  }
  return w.__portfolioAudioCtx
}

/** Soft whoosh — chapter accent only (never while muted). */
export function playWhoosh(intensity = 1): void {
  if (experienceState.audioMuted) return
  try {
    const ac = getAudioContext()
    void ac.resume()
    const now = ac.currentTime
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    const filter = ac.createBiquadFilter()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(180, now)
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.45)
    filter.type = 'lowpass'
    filter.frequency.value = 700
    const peak = 0.06 * intensity
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45)
    osc.connect(filter)
    filter.connect(gain)
    gain.connect(ac.destination)
    osc.start(now)
    osc.stop(now + 0.5)
  } catch {
    // Audio optional
  }
}

export async function unlockAudio(): Promise<void> {
  try {
    const ac = getAudioContext()
    if (ac.state === 'suspended') await ac.resume()
  } catch {
    // ignore
  }
  await startAmbient()
  playWhoosh(0.55)
}

export { startAmbient, stopAmbient }

/**
 * Ambient bus — HTMLAudio mute is authoritative.
 * Default muted (autoplay-with-sound is blocked without a gesture, esp. on mobile).
 * Playback starts after the opt-in notice or header unmute from a real tap.
 */
export function AudioBus() {
  const { audioMuted } = usePreferences()
  const reduced = useReducedMotion()
  const ready = useRef(false)

  useEffect(() => {
    experienceState.audioMuted = audioMuted
    setAmbientMutedFlag(audioMuted || reduced)

    if (reduced || audioMuted) {
      void stopAmbient()
      return
    }
    void startAmbient()
  }, [audioMuted, reduced])

  useEffect(() => {
    if (reduced || audioMuted) {
      ready.current = false
      return
    }

    // Skip the first emission so mount doesn't whoosh.
    ready.current = false
    const id = window.setTimeout(() => {
      ready.current = true
    }, 400)

    const unsubscribe = onActiveChapterChange(() => {
      if (!ready.current || experienceState.audioMuted) return
      playWhoosh(0.85)
    })

    return () => {
      window.clearTimeout(id)
      unsubscribe()
    }
  }, [reduced, audioMuted])

  useEffect(() => {
    return () => {
      void stopAmbient()
    }
  }, [])

  return null
}
