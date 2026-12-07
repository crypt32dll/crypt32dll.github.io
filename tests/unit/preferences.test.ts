import { describe, expect, it } from 'vitest'
import { orientationToPointer } from '@/lib/device-orientation'
import {
  nextMotionPreference,
  nextTheme,
  normalizeThemePreference,
  resolveReducedMotion,
  resolveTheme,
} from '@/lib/preferences'

describe('resolveTheme', () => {
  it('honors explicit light and dark', () => {
    expect(resolveTheme('light')).toBe('light')
    expect(resolveTheme('dark')).toBe('dark')
  })
})

describe('normalizeThemePreference', () => {
  it('keeps light and dark', () => {
    expect(normalizeThemePreference('light', true)).toBe('light')
    expect(normalizeThemePreference('dark', false)).toBe('dark')
  })

  it('maps legacy system to the current OS scheme', () => {
    expect(normalizeThemePreference('system', true)).toBe('dark')
    expect(normalizeThemePreference('system', false)).toBe('light')
  })

  it('defaults unknown values to dark', () => {
    expect(normalizeThemePreference(null, false)).toBe('dark')
    expect(normalizeThemePreference('auto', true)).toBe('dark')
  })
})

describe('resolveReducedMotion', () => {
  it('forces reduce or full', () => {
    expect(resolveReducedMotion('reduce', false)).toBe(true)
    expect(resolveReducedMotion('full', true)).toBe(false)
  })

  it('follows system OS preference only when preference is system', () => {
    expect(resolveReducedMotion('system', true)).toBe(true)
    expect(resolveReducedMotion('system', false)).toBe(false)
  })

  it('keeps full motion even on coarse pointers', () => {
    expect(resolveReducedMotion('full', false, true)).toBe(false)
    expect(resolveReducedMotion('full', true, true)).toBe(false)
    expect(resolveReducedMotion('reduce', false, true)).toBe(true)
  })
})

describe('nextTheme', () => {
  it('toggles light ↔ dark', () => {
    expect(nextTheme('light')).toBe('dark')
    expect(nextTheme('dark')).toBe('light')
  })
})

describe('nextMotionPreference', () => {
  it('enables reduce when motion is currently allowed', () => {
    expect(nextMotionPreference('system', false)).toBe('reduce')
    expect(nextMotionPreference('full', true)).toBe('reduce')
  })

  it('returns to full when leaving reduced', () => {
    expect(nextMotionPreference('reduce', false)).toBe('full')
    expect(nextMotionPreference('system', true)).toBe('full')
  })
})

describe('orientationToPointer', () => {
  it('maps gamma / beta into a clamped pointer', () => {
    const centered = orientationToPointer(55, 0)
    expect(centered?.x).toBe(0)
    expect(centered?.y).toBe(0)
    expect(orientationToPointer(55, 32)?.x).toBe(1)
    expect(orientationToPointer(null, 10)).toBeNull()
  })
})
