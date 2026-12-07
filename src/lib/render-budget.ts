import type { QualityTier } from '@/lib/experience-state'

/** Frame-local GL policy — resolved once from quality, consumed by canvas + PostFX. */
export type RenderBudget = {
  tier: QualityTier
  particles: number
  environment: boolean
  shadows: boolean
  postFx: boolean
  /** Multiplier applied to chapter bloomIntensity */
  bloomScale: number
  bloomCap: number
  bloomThreshold: number
  multisampling: number
  /** DoF stays gated off — soft bokeh fought the cube read */
  dof: boolean
  allowChromatic: boolean
  dpr: [number, number]
  antialias: boolean
  noiseOpacity: number
  vignetteDarkness: number
  /** Continuous RAF vs invalidate-on-scroll — prefer demand for scroll FPS */
  continuous: boolean
  /** Fullscreen FBM aura — off on balanced/lite so scroll stays CSS-only */
  aura: boolean
  /** Aura shader octave budget */
  auraOctaves: number
}

/**
 * Desktop default is `balanced`. Continuous RAF + Lenis was the main scroll stutter source.
 * All tiers stay on demand frames; CSS atmosphere covers idle presence.
 */
const BUDGETS: Record<QualityTier, RenderBudget> = {
  cinematic: {
    tier: 'cinematic',
    particles: 48,
    environment: false,
    shadows: false,
    postFx: false,
    bloomScale: 0,
    bloomCap: 0,
    bloomThreshold: 1,
    multisampling: 0,
    dof: false,
    allowChromatic: false,
    dpr: [1, 1.1],
    antialias: true,
    noiseOpacity: 0,
    vignetteDarkness: 0,
    continuous: false,
    aura: true,
    auraOctaves: 2,
  },
  balanced: {
    tier: 'balanced',
    particles: 0,
    environment: false,
    shadows: false,
    postFx: false,
    bloomScale: 0,
    bloomCap: 0,
    bloomThreshold: 1,
    multisampling: 0,
    dof: false,
    allowChromatic: false,
    dpr: [1, 1],
    antialias: false,
    noiseOpacity: 0,
    vignetteDarkness: 0,
    continuous: false,
    aura: false,
    auraOctaves: 0,
  },
  lite: {
    tier: 'lite',
    particles: 0,
    environment: false,
    shadows: false,
    postFx: false,
    bloomScale: 0,
    bloomCap: 0,
    bloomThreshold: 1,
    multisampling: 0,
    dof: false,
    allowChromatic: false,
    dpr: [1, 1],
    antialias: false,
    noiseOpacity: 0,
    vignetteDarkness: 0,
    continuous: false,
    aura: false,
    auraOctaves: 0,
  },
}

export function resolveRenderBudget(tier: QualityTier): RenderBudget {
  return BUDGETS[tier]
}

/** Cap chapter bloom against the active budget. */
export function resolveBloomIntensity(chapterBloom: number, budget: RenderBudget): number {
  if (!budget.postFx) return 0
  return Math.min(budget.bloomCap, chapterBloom * budget.bloomScale)
}
