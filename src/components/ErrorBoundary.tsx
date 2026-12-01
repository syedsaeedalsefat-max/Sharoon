import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallbackTitle?: string
}

interface State {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Prevent unhandled crash from blanking the entire UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="marine-panel flex min-h-[200px] flex-col items-center justify-center rounded-2xl p-6 text-center">
          <p className="text-sm font-bold text-amber-300">
            {this.props.fallbackTitle ?? 'Component Render Notice'}
          </p>
          <p className="mt-1 text-xs text-slate-400">{this.state.message}</p>
        </div>
      )
    }
    return this.props.children
  }
}
