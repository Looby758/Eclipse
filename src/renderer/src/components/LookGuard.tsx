import { Component, type ReactNode } from 'react'
import { useLook } from '../lib/look'

/**
 * If a page breaks while drawing, shows what went wrong instead of a blank window,
 * with a way back to the Legacy look and a way to try again.
 */
export default class LookGuard extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error): { error: Error } {
    return { error }
  }

  componentDidCatch(error: Error): void {
    console.error('Eclipse could not draw this page', error)
  }

  render(): ReactNode {
    const { error } = this.state
    if (!error) return this.props.children
    const modern = useLook.getState().look !== 'legacy'
    const retry = (): void => this.setState({ error: null })
    return (
      <div className="look-guard" role="alert">
        <h1>Eclipse couldn’t draw this page</h1>
        <p>Your library is safe. {modern ? 'You can switch to the Legacy look for now, or try again.' : 'Try again, or restart Eclipse.'}</p>
        <pre>{error.message}</pre>
        <div className="row">
          {modern && (
            <button className="btn" onClick={() => (useLook.getState().set('legacy'), retry())}>
              Use the Legacy look
            </button>
          )}
          <button className="btn glass" onClick={retry}>
            Try again
          </button>
        </div>
      </div>
    )
  }
}
