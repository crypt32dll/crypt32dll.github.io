type ActiveViewTransition = {
  finished: Promise<unknown>
}

/** Keep in sync with `--vt-move` in globals.css */
export const PROJECT_MORPH_MS = 900

/** Pause after morph before copy fade-up starts */
export const PROJECT_COPY_BREATH_MS = 80

function getActiveViewTransition(): ActiveViewTransition | null {
  const doc = document as Document & {
    activeViewTransition?: ActiveViewTransition | null
  }
  return doc.activeViewTransition ?? null
}

function waitFinished(vt: ActiveViewTransition): Promise<void> {
  return vt.finished.then(() => undefined).catch(() => undefined)
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

/**
 * Poll briefly — React sometimes starts the View Transition a few frames after mount.
 */
async function findActiveViewTransition(windowMs = 180): Promise<ActiveViewTransition | null> {
  const started = performance.now()
  let vt = getActiveViewTransition()
  while (!vt && performance.now() - started < windowMs) {
    await delay(16)
    vt = getActiveViewTransition()
  }
  return vt
}

/**
 * Card → case study: wait for morph duration from navigation start, then a short breath.
 * Direct load: short beat only.
 */
export async function whenHeroCopyCanReveal(morphMs: number = PROJECT_MORPH_MS): Promise<void> {
  const started = performance.now()
  const vt = await findActiveViewTransition()

  if (!vt) {
    await delay(60)
    return
  }

  await waitFinished(vt)
  const remaining = morphMs - (performance.now() - started)
  if (remaining > 16) await delay(remaining)
  await delay(PROJECT_COPY_BREATH_MS)
}
