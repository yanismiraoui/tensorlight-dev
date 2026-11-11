import { createElement, type ComponentType } from 'react'

export interface LazyPage {
  (): JSX.Element
  /** start fetching the page's chunk; resolves when it is ready (or has failed) */
  preload: () => Promise<void>
}

/**
 * A route component that loads its chunk on demand and can be warmed up ahead
 * of the click. Unlike React.lazy it renders synchronously once the chunk has
 * arrived, so a preloaded page mounts with no fallback frame.
 */
export function lazyPage(load: () => Promise<{ default: ComponentType }>): LazyPage {
  let mod: ComponentType | null = null
  let promise: Promise<void> | null = null
  let error: unknown = null
  const preload = () =>
    (promise ??= load().then(
      (m) => {
        mod = m.default
      },
      (e) => {
        error = e
      },
    ))
  function Page() {
    if (mod) return createElement(mod)
    if (error) {
      // hand the failure to the route's error boundary, and let a retry fetch again
      const e = error
      error = null
      promise = null
      throw e
    }
    throw preload()
  }
  Page.preload = preload
  return Page
}
