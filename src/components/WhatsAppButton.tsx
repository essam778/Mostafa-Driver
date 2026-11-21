import { useState } from 'react'
import { MessageCircle, X } from 'lucide-react'
import { useI18n } from '../context/I18nContext'

// Default WhatsApp number for Submarina Trips
const DEFAULT_WHATSAPP_NUMBER = '201146075858'

export default function WhatsAppButton({ phone = DEFAULT_WHATSAPP_NUMBER }: { phone?: string }) {
  const { t, isRtl } = useI18n()
  const [showTooltip, setShowTooltip] = useState(true)
  const cleanPhone = phone.replace(/\D/g, '')

  const defaultMsg = encodeURIComponent(
    isRtl
      ? 'مرحباً شركة Submarina Trips! أود الاستفسار عن رحلة في مصر.'
      : "Hello Submarina Trips! I'm planning a trip in Egypt and have a question."
  )
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${defaultMsg}`

  return (
    <div className="fixed bottom-6 right-6 rtl:right-auto rtl:left-6 z-40 flex flex-col items-end rtl:items-start gap-2">
      {showTooltip && (
        <div className="relative flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 shadow-xl border border-ink/10 text-xs font-medium text-ink transition-all animate-bounce">
          <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{t('chat.floatingBtn')}</span>
          <button
            type="button"
            onClick={() => setShowTooltip(false)}
            className="ml-1 rtl:ml-0 rtl:mr-1 p-2 min-w-[36px] min-h-[36px] flex items-center justify-center text-muted hover:text-ink transition-colors"
            aria-label="Close message"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-[#25D366]/30 transition-all duration-300 hover:scale-110 hover:shadow-xl hover:shadow-[#25D366]/40 focus:outline-none focus:ring-4 focus:ring-[#25D366]/30"
        aria-label="Chat directly with Submarina Trips on WhatsApp"
      >
        <span className="absolute -top-1 -right-1 flex h-4 w-4">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75"></span>
          <span className="relative inline-flex h-4 w-4 rounded-full bg-emerald-400 border-2 border-white"></span>
        </span>
        <MessageCircle className="h-7 w-7 fill-current" />
      </a>
    </div>
  )
}

