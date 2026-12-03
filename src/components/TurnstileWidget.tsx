import { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react'
import { AlertCircle, MessageCircle } from 'lucide-react'
import { APP_CONFIG } from '../lib/config'
import { getLocalizedBookingError } from '../lib/turnstileErrors'

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        params: {
          sitekey: string
          callback?: (token: string) => void
          'error-callback'?: (errorCode?: string) => void
          'expired-callback'?: () => void
          theme?: 'light' | 'dark' | 'auto'
          language?: string
          size?: 'normal' | 'compact' | 'flexible'
        }
      ) => string
      reset: (widgetId: string) => void
      remove: (widgetId: string) => void
    }
  }
}

export interface TurnstileWidgetHandle {
  reset: () => void
}

interface TurnstileWidgetProps {
  onVerify: (token: string) => void
  onError?: (error: string) => void
  onExpire?: () => void
  lang?: string
}

const CLOUDFLARE_SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
// Public test sitekey from Cloudflare docs that always passes
const DUMMY_TEST_SITE_KEY = '1x00000000000000000000AA'

export const TurnstileWidget = forwardRef<TurnstileWidgetHandle, TurnstileWidgetProps>(
  ({ onVerify, onError, onExpire, lang = 'en' }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null)
    const widgetIdRef = useRef<string | null>(null)
    const [loadError, setLoadError] = useState(false)
    const [isLoaded, setIsLoaded] = useState(false)

    const siteKey =
      (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim() ||
      DUMMY_TEST_SITE_KEY

    useImperativeHandle(ref, () => ({
      reset: () => {
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.reset(widgetIdRef.current)
          } catch (e) {
            console.warn('[TurnstileWidget] Reset notice:', e)
          }
        }
      },
    }))

    useEffect(() => {
      let isMounted = true

      function renderWidget() {
        if (!containerRef.current || !window.turnstile || widgetIdRef.current) return
        try {
          const id = window.turnstile.render(containerRef.current, {
            sitekey: siteKey,
            callback: (token: string) => {
              if (isMounted) onVerify(token)
            },
            'error-callback': () => {
              if (isMounted) {
                onError?.('turnstile_failed')
              }
            },
            'expired-callback': () => {
              if (isMounted) onExpire?.()
            },
            theme: 'light',
            size: 'flexible',
            language: lang === 'ar' ? 'ar' : lang,
          })
          widgetIdRef.current = id
          if (isMounted) setIsLoaded(true)
        } catch (renderEx) {
          console.warn('[TurnstileWidget] Render notice:', renderEx)
          if (isMounted) setLoadError(true)
        }
      }

      // Check if Cloudflare Turnstile script is already present
      if (window.turnstile) {
        renderWidget()
        return
      }

      // Check if script tag is already injected
      let script = document.querySelector<HTMLScriptElement>(
        `script[src="${CLOUDFLARE_SCRIPT_URL}"]`
      )

      if (!script) {
        script = document.createElement('script')
        script.src = CLOUDFLARE_SCRIPT_URL
        script.async = true
        script.defer = true
        script.crossOrigin = 'anonymous'

        script.onload = () => {
          if (!isMounted) return
          renderWidget()
        }

        script.onerror = () => {
          if (!isMounted) return
          console.warn('[TurnstileWidget] Script failed to load')
          setLoadError(true)
          onError?.('turnstile_load_failed')
        }

        document.head.appendChild(script)
      } else {
        // Script is already in the DOM, poll or wait for onload
        const checkInterval = setInterval(() => {
          if (window.turnstile) {
            clearInterval(checkInterval)
            if (isMounted) renderWidget()
          }
        }, 100)

        const timeout = setTimeout(() => {
          clearInterval(checkInterval)
          if (isMounted && !widgetIdRef.current) {
            setLoadError(true)
            onError?.('turnstile_load_failed')
          }
        }, 8000)

        return () => {
          clearInterval(checkInterval)
          clearTimeout(timeout)
        }
      }

      return () => {
        isMounted = false
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.remove(widgetIdRef.current)
          } catch {}
          widgetIdRef.current = null
        }
      }
    }, [siteKey, lang, onVerify, onError, onExpire])

    if (loadError) {
      return (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-4 text-center my-3 text-xs text-amber-900">
          <div className="flex items-center justify-center gap-2 mb-2 font-bold">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>{getLocalizedBookingError('turnstile_load_failed', lang)}</span>
          </div>
          <p className="text-[11px] text-amber-800/80 mb-2">
            {lang === 'ar'
              ? 'يمكنك دائماً إتمام حجزك مباشرة مع الكابتن مصطفى عبر واتساب بدون أي انتظار.'
              : 'You can instantly book directly with Captain Mostafa on WhatsApp.'}
          </p>
          <a
            href={`https://wa.me/${APP_CONFIG.driverPhone}?text=${encodeURIComponent(
              lang === 'ar'
                ? 'مرحباً كابتن مصطفى! أود حجز رحلة مباشرة.'
                : 'Hello Submarina Trips! I would like to book a private ride directly.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 text-xs shadow-xs transition-colors"
          >
            <MessageCircle className="h-3.5 w-3.5 fill-white" />
            <span>{lang === 'ar' ? 'تواصل عبر واتساب' : 'Chat on WhatsApp'}</span>
          </a>
        </div>
      )
    }

    return (
      <div className="my-3 flex w-full min-w-0 flex-col items-center justify-center min-h-[65px]">
        <div ref={containerRef} className="cf-turnstile-container w-full min-w-0 max-w-full overflow-hidden" />
        {!isLoaded && (
          <div className="text-xs text-muted/60 animate-pulse py-2">
            {lang === 'ar' ? 'جارٍ التحقق الأمني...' : 'Verifying security check...'}
          </div>
        )}
      </div>
    )
  }
)

TurnstileWidget.displayName = 'TurnstileWidget'

export default TurnstileWidget
