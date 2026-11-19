import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PhoneCall, ShieldCheck, Car, Users, CheckCircle2 } from 'lucide-react'
import { useI18n } from '../context/I18nContext'
import { supabase, cleanPhone } from '../lib/supabase'

interface FleetAndExperienceProps {
  phone?: string | null
}

interface PhotoItem {
  id?: string
  url: string
  tag: string
  caption: string
}

export default function FleetAndExperience({ phone = '201098459135' }: FleetAndExperienceProps) {
  const { t, lang } = useI18n()
  const formattedPhone = cleanPhone(phone || '201098459135')
  const [photos, setPhotos] = useState<PhotoItem[]>([])

  useEffect(() => {
    // Only load authentic photos uploaded by admin from the Supabase dashboard
    supabase
      .from('destinations')
      .select('id, name, badge, image_url, description')
      .ilike('slug', 'tourist-photo-%')
      .eq('is_active', true)
      .order('slug', { ascending: false })
      .then(
        ({ data }) => {
          if (data && data.length > 0) {
            const custom = data.map((d) => ({
              id: d.id,
              url: d.image_url || '',
              tag: d.badge || 'VIP Chauffeur & Excursion',
              caption: d.name || d.description || 'Submarina Trips Experience',
            })).filter((p) => p.url)
            setPhotos(custom)
          } else {
            setPhotos([])
          }
        },
        (err: unknown) => {
          console.warn('[FleetAndExperience] Custom gallery photos load notice:', err)
        }
      )
  }, [])

  return (
    <section id="fleet" className="bg-sand/70 py-10 sm:py-20 px-4 sm:px-6 border-y border-ink/10 overflow-hidden">
      <div className="mx-auto max-w-[1280px]">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center mb-8 sm:mb-12">
          <p className="label text-nile">{t('fleet.badge')}</p>
          <h2 className="mt-2 text-2xl sm:text-4xl lg:text-5xl font-black leading-tight tracking-tight text-ink">
            {t('fleet.heading')}
          </h2>
          <p className="mt-2.5 sm:mt-4 text-xs sm:text-base text-muted leading-relaxed">
            {t('fleet.sub')}
          </p>
        </div>

        {/* Tourist with Cars & Excursions Photo Showcase - Only Admin Uploaded Photos */}
        {photos.length > 0 ? (
          <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 overflow-x-auto sm:overflow-visible pb-4 sm:pb-0 snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 mb-10 sm:mb-12">
            {photos.map((item, idx) => (
              <div
                key={item.id || idx}
                className="group relative overflow-hidden rounded-3xl bg-ink shadow-lg aspect-[4/3] border border-ink/10 w-[82vw] max-w-[320px] sm:w-auto shrink-0 sm:shrink snap-center"
              >
                <img
                  src={item.url}
                  alt={item.caption}
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  loading="lazy"
                  decoding="async"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <span className="inline-block rounded-full bg-nile px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                    {item.tag}
                  </span>
                  <p className="mt-1 text-sm font-bold leading-snug drop-shadow line-clamp-1">{item.caption}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Clean Fleet Highlights Card if no custom photos uploaded yet */
          <div className="grid sm:grid-cols-3 gap-4 sm:gap-6 mb-10 sm:mb-12 max-w-4xl mx-auto">
            <div className="rounded-2xl bg-white p-5 border border-ink/10 shadow-xs text-center space-y-2">
              <div className="mx-auto h-10 w-10 rounded-xl bg-nile/10 text-nile flex items-center justify-center">
                <Car className="h-5 w-5" />
              </div>
              <h4 className="font-black text-sm text-ink">Modern Air-Conditioned Fleet</h4>
              <p className="text-xs text-muted">Toyota HiAce passenger vans & luxury sedans maintained to executive standards.</p>
            </div>
            <div className="rounded-2xl bg-white p-5 border border-ink/10 shadow-xs text-center space-y-2">
              <div className="mx-auto h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h4 className="font-black text-sm text-ink">Licensed Tourism Chauffeurs</h4>
              <p className="text-xs text-muted">Police-cleared tourism certified drivers for all intercity checkpoints.</p>
            </div>
            <div className="rounded-2xl bg-white p-5 border border-ink/10 shadow-xs text-center space-y-2">
              <div className="mx-auto h-10 w-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h4 className="font-black text-sm text-ink">Zero Advance Deposit</h4>
              <p className="text-xs text-muted">Guaranteed fixed rates in USD. Pay cash directly to your driver upon arrival.</p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3.5 text-center">
          <Link
            to={`/${lang}/book`}
            className="inline-flex items-center gap-2 rounded-full bg-nile px-7 py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-ink transition-colors"
          >
            <span>{t('fleet.bookWith')}</span>
          </Link>
          <a
            href={`https://wa.me/${formattedPhone}?text=Hello%20Submarina%20Trips!%20I%20would%20like%20to%20inquire%20about%20a%20private%20transfer.`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-ink/20 bg-white px-6 py-3 text-xs sm:text-sm font-bold text-ink hover:bg-sand transition-colors shadow-sm"
          >
            <PhoneCall className="h-4 w-4 text-emerald-600" />
            <span>{t('fleet.whatsapp')}</span>
          </a>
        </div>
      </div>
    </section>
  )
}
