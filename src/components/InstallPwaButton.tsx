import { useEffect, useState } from 'react'
import { Download, Smartphone } from 'lucide-react'
import { useI18n } from '../context/I18nContext'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

interface NavigatorStandalone extends Navigator {
  standalone?: boolean
}

export default function InstallPwaButton({ className = '' }: { className?: string }) {
  const { t } = useI18n()
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstallable, setIsInstallable] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)

  useEffect(() => {
    // Check if running as standalone PWA
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as NavigatorStandalone).standalone) {
      setIsInstalled(true)
      return
    }

    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setIsInstallable(true)
    }

    window.addEventListener('beforeinstallprompt', handler)
    window.addEventListener('appinstalled', () => {
      setIsInstalled(true)
      setIsInstallable(false)
      setDeferredPrompt(null)
    })

    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      // If iOS Safari or unsupported, show friendly tip
      alert('To install on your phone:\n\n• On iPhone (Safari): Tap the Share button below, then tap "Add to Home Screen".\n• On Android (Chrome): Tap the 3 dots menu, then tap "Install App" or "Add to Home Screen".')
      return
    }

    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setIsInstallable(false)
    }
    setDeferredPrompt(null)
  }

  if (isInstalled) return null

  return (
    <button
      type="button"
      onClick={handleInstallClick}
      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-black text-emerald-300 hover:bg-emerald-500 hover:text-white transition-all shadow-sm ${className}`}
      title="Submarina Trips"
      aria-label={`${t('footer.installApp')} - Submarina Trips`}
    >
      <Smartphone className="h-3.5 w-3.5" />
      <span>{t('footer.installApp')}</span>
    </button>
  )
}
