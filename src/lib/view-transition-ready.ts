type ActiveViewTransition = {
  finished: Promise<unknown>
}

function getActiveViewTransition(): ActiveViewTransition | null {
  const doc = document as Document & {
    activeViewTransition?: ActiveViewTransition | null
  }
  return doc.activeViewTransition ?? null
}

function waitFor(vt: ActiveViewTransition): Promise<void> {
  return vt.finished.then(() => undefined).catch(() => undefined)
}

/**
 * Resolves after the current same-document View Transition ends.
 * If none is active (direct load / unsupported), resolves on the next frames.
 */
export function whenViewTransitionSettled(): Promise<void> {
  const current = getActiveViewTransition()
  if (current) return waitFor(current)

  return new Promise((resolve) => {
    // React may start the transition one frame after mount.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const next = getActiveViewTransition()
        if (next) {
          void waitFor(next).then(resolve)
          return
        }
        resolve()
      })
    })
  })
}
