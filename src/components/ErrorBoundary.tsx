import React, { Component, ErrorInfo, ReactNode } from 'react'
import { MessageCircle, RefreshCw, AlertTriangle } from 'lucide-react'
import { APP_CONFIG } from '../lib/config'
import { logClientError } from '../lib/analytics'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary] Uncaught application error:', error, errorInfo)
    logClientError(error, `ErrorBoundary: ${errorInfo?.componentStack?.slice(0, 300) || ''}`)
  }

  public render() {
    if (this.state.hasError) {
      const isArabic = typeof window !== 'undefined' && window.location.pathname.startsWith('/ar')
      const driverPhone = APP_CONFIG.driverPhone
      const waUrl = `https://wa.me/${driverPhone}?text=${encodeURIComponent(
        isArabic
          ? 'مرحباً كابتن مصطفى، واجهت مشكلة تقنية في الموقع وأود المتابعة معك مباشرة.'
          : 'Hello Submarina Trips! I experienced an issue on the website and would like to connect directly.'
      )}`

      return (
        <main className="min-h-screen bg-sand/30 flex items-center justify-center p-6 text-center">
          <div className="max-w-md w-full rounded-3xl bg-white p-8 sm:p-10 shadow-xl border border-ink/10">
            <div className="flex h-14 w-14 mx-auto items-center justify-center rounded-2xl bg-amber-100 text-amber-600 mb-4">
              <AlertTriangle className="h-7 w-7" />
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-ink mb-2">
              {isArabic ? 'عذراً، حدث خطأ غير متوقع' : 'Something went wrong'}
            </h1>

            <p className="text-xs sm:text-sm text-muted mb-6 leading-relaxed">
              {isArabic
                ? 'واجه التطبيق مشكلة غير متوقعة. يمكنك إعادة تحميل الصفحة أو التواصل مباشرة مع الكابتن مصطفى عبر واتساب.'
                : 'An unexpected application error occurred. You can reload the page or message Captain Mostafa directly on WhatsApp.'}
            </p>

            <div className="flex flex-col gap-3">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3.5 text-sm shadow-md transition-all"
              >
                <MessageCircle className="h-4 w-4 fill-white" />
                <span>{isArabic ? 'تواصل عبر واتساب' : 'Chat on WhatsApp'}</span>
              </a>

              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-sand/70 hover:bg-sand text-ink font-bold px-6 py-3 text-xs transition-colors border border-ink/10"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{isArabic ? 'إعادة تحميل الصفحة' : 'Reload Page'}</span>
              </button>
            </div>
          </div>
        </main>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
