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
  /** Continuous RAF vs invalidate-on-scroll (reduced only) */
  continuous: boolean
  /** Aura shader octave budget: 5 cinematic, 3 balanced, 2 lite */
  auraOctaves: number
}

const BUDGETS: Record<QualityTier, RenderBudget> = {
  cinematic: {
    tier: 'cinematic',
    particles: 360,
    environment: false,
    shadows: false,
    postFx: true,
    bloomScale: 0.28,
    bloomCap: 0.1,
    bloomThreshold: 0.7,
    multisampling: 0,
    dof: false,
    allowChromatic: true,
    dpr: [1, 1.5],
    antialias: true,
    noiseOpacity: 0,
    vignetteDarkness: 0.26,
    continuous: true,
    auraOctaves: 5,
  },
  balanced: {
    tier: 'balanced',
    particles: 180,
    environment: false,
    shadows: false,
    postFx: false,
    bloomScale: 0,
    bloomCap: 0,
    bloomThreshold: 1,
    multisampling: 0,
    dof: false,
    allowChromatic: false,
    dpr: [1, 1.25],
    antialias: true,
    noiseOpacity: 0,
    vignetteDarkness: 0,
    continuous: true,
    auraOctaves: 3,
  },
  lite: {
    tier: 'lite',
    // Ambient nebula so the hero feels alive before scroll (reduced forces 0 in scene)
    particles: 96,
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
    // Continuous so idle drift runs on the hero without waiting for scroll
    continuous: true,
    auraOctaves: 2,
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
