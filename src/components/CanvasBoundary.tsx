import { Component, type ReactNode } from 'react'

/**
 * Keeps the page when the 3D canvas fails. Without WebGL (old GPUs, locked-down
 * browsers, and the headless renderers search engines use) creating the
 * renderer throws, and an uncaught render error unmounts the whole app, leaving
 * an empty page. The text is the content; the canvas is decoration.
 */
export default class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.warn('[tensorlight] 3D canvas disabled:', error)
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
