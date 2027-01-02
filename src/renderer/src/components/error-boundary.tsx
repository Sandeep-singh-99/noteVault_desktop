import { Component, type ErrorInfo, type JSX, type ReactNode } from 'react'
import { AlertTriangle, FolderOpen, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ErrorBoundaryProps {
  children: ReactNode
  title?: string
  description?: string
  resetKey?: string | number
  compact?: boolean
  onRetry?: () => void
  onSecondaryAction?: () => void
  secondaryActionLabel?: string
  onOpenFolder?: () => void
  onError?: (error: Error, info: ErrorInfo) => void
  fallback?: (state: { error: Error; reset: () => void }) => ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[ErrorBoundary:${this.props.title ?? 'view'}]`, error, info.componentStack)
    this.props.onError?.(error, info)
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null })
    }
  }

  private reset = (): void => {
    this.setState({ error: null })
    this.props.onRetry?.()
  }

  render(): ReactNode {
    const { error } = this.state
    if (!error) return this.props.children

    if (this.props.fallback) {
      return this.props.fallback({ error, reset: this.reset })
    }

    const {
      title = 'Something went wrong',
      description = 'This section ran into an unexpected error. Your other tabs and data are safe.',
      compact = false,
      onSecondaryAction,
      secondaryActionLabel = 'Go home',
      onOpenFolder
    } = this.props

    return (
      <div
        role="alert"
        className={
          compact
            ? 'flex h-full min-h-0 flex-col items-center justify-center gap-2 p-3 text-center text-xs text-muted-foreground'
            : 'flex h-full min-h-0 w-full flex-col items-center justify-center gap-3 p-6 text-center'
        }
      >
        <div
          className={
            compact
              ? 'flex size-8 items-center justify-center rounded-md bg-destructive/10 text-destructive'
              : 'flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive'
          }
        >
          <AlertTriangle size={compact ? 16 : 20} aria-hidden="true" />
        </div>
        <div className="max-w-md space-y-1">
          <h3 className={compact ? 'text-xs font-semibold text-foreground' : 'text-sm font-semibold text-foreground'}>
            {title}
          </h3>
          {!compact && <p className="text-xs text-muted-foreground">{description}</p>}
          {error.message && (
            <details className="pt-1 text-left">
              <summary className="cursor-pointer text-center text-[11px] text-muted-foreground hover:text-foreground">
                Error details
              </summary>
              <pre className="mt-1.5 max-h-28 overflow-auto rounded-md border border-border bg-muted/40 p-2 font-mono text-[10.5px] whitespace-pre-wrap text-foreground">
                {error.message}
              </pre>
            </details>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="cursor-pointer gap-1.5"
            onClick={this.reset}
          >
            <RotateCcw size={13} aria-hidden="true" />
            Retry
          </Button>
          {onSecondaryAction && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="cursor-pointer"
              onClick={onSecondaryAction}
            >
              {secondaryActionLabel}
            </Button>
          )}
          {onOpenFolder && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="cursor-pointer gap-1.5"
              onClick={onOpenFolder}
            >
              <FolderOpen size={13} aria-hidden="true" />
              Open in folder
            </Button>
          )}
        </div>
      </div>
    )
  }
}

export function AppCrashFallback({ error }: { error: Error }): JSX.Element {
  return (
    <div
      role="alert"
      className="flex h-svh w-full flex-col items-center justify-center gap-3 bg-background p-6 text-center text-foreground"
    >
      <div className="flex size-11 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <AlertTriangle size={22} aria-hidden="true" />
      </div>
      <div className="max-w-md space-y-1">
        <h1 className="text-base font-semibold">NoteVault encountered an error</h1>
        <p className="text-xs text-muted-foreground">
          Your vault files on disk are safe. Reload the workspace to continue.
        </p>
        {error.message && (
          <pre className="mt-2 max-h-32 overflow-auto rounded-md border border-border bg-muted/40 p-2 text-left font-mono text-[11px] whitespace-pre-wrap">
            {error.message}
          </pre>
        )}
      </div>
      <Button
        type="button"
        size="sm"
        className="cursor-pointer gap-1.5"
        onClick={() => window.location.reload()}
      >
        <RotateCcw size={13} aria-hidden="true" />
        Reload workspace
      </Button>
    </div>
  )
}
