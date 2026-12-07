import { describe, expect, it } from 'vitest'
import { CHAPTER_SCRIPT } from '@/lib/experience-state'
import { resolveBloomIntensity, resolveRenderBudget } from '@/lib/render-budget'
import {
  clampScrollVelocity,
  pinEndFromFraction,
  planChapterPins,
  readDocumentProgress,
  tokenizeHeadline,
} from '@/lib/scroll/adapters'

describe('resolveRenderBudget', () => {
  it('gates DoF on every tier', () => {
    for (const tier of ['cinematic', 'balanced', 'lite'] as const) {
      expect(resolveRenderBudget(tier).dof).toBe(false)
    }
  })

  it('keeps every tier on demand frames for scroll FPS', () => {
    for (const tier of ['cinematic', 'balanced', 'lite'] as const) {
      const budget = resolveRenderBudget(tier)
      expect(budget.continuous).toBe(false)
      expect(budget.postFx).toBe(false)
      expect(budget.dpr[1]).toBeLessThanOrEqual(1.1)
    }
  })

  it('keeps desktop balanced CSS-only (no aura / particles)', () => {
    const balanced = resolveRenderBudget('balanced')
    expect(balanced.particles).toBe(0)
    expect(balanced.aura).toBe(false)
    expect(balanced.antialias).toBe(false)
  })

  it('caps cinematic particles for occasional demand paints', () => {
    const cinematic = resolveRenderBudget('cinematic')
    expect(cinematic.aura).toBe(true)
    expect(cinematic.particles).toBeLessThanOrEqual(64)
    expect(cinematic.multisampling).toBe(0)
  })

  it('disables postFx bloom math when postFx is off', () => {
    expect(resolveBloomIntensity(0.5, resolveRenderBudget('cinematic'))).toBe(0)
    expect(resolveBloomIntensity(0.2, resolveRenderBudget('lite'))).toBe(0)
  })
})

describe('scroll adapters', () => {
  it('reads document progress', () => {
    expect(readDocumentProgress(0, 2000, 1000)).toBe(0)
    expect(readDocumentProgress(500, 2000, 1000)).toBe(0.5)
    expect(readDocumentProgress(0, 800, 1000)).toBe(0)
  })

  it('clamps scroll velocity into bus range', () => {
    expect(clampScrollVelocity(80)).toBe(1.5)
    expect(clampScrollVelocity(-80)).toBe(-1.5)
    expect(clampScrollVelocity(20)).toBe(0.5)
  })

  it('plans chapter pins from CHAPTER_SCRIPT', () => {
    const pins = planChapterPins(CHAPTER_SCRIPT)
    expect(pins.every((p) => p.end.startsWith('+='))).toBe(true)
    expect(pins.map((p) => p.id)).toEqual(CHAPTER_SCRIPT.filter((c) => c.pin).map((c) => c.id))
    expect(pinEndFromFraction(0.28)).toBe('+=28%')
  })

  it('tokenizes headlines without DOM', () => {
    expect(tokenizeHeadline('Hello world')).toEqual([
      { kind: 'word', value: 'Hello' },
      { kind: 'space', value: ' ' },
      { kind: 'word', value: 'world' },
    ])
  })
})
