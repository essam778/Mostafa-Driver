import { useState, useEffect, FormEvent } from 'react'
import { Star, CheckCircle, Plus, X, MessageSquareQuote, ShieldCheck, Heart } from 'lucide-react'
import CountrySelect, { COUNTRIES } from './CountrySelect'
import { useI18n } from '../context/I18nContext'
import { fetchApprovedReviews } from '../lib/publicApi'

export interface RealReview {
  id: string
  guest_name: string
  guest_country: string
  guest_flag: string
  trip_route: string
  rating: number
  review_text: string
  is_verified?: boolean
  created_at?: string
}

export default function ReviewsSection() {
  const { lang, t } = useI18n()
  const [reviews, setReviews] = useState<RealReview[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submittedMsg, setSubmittedMsg] = useState('')
  const [submitError, setSubmitError] = useState('')

  // Form State
  const [rating, setRating] = useState(5)
  const [name, setName] = useState('')
  const [country, setCountry] = useState('United Kingdom')
  const [trip, setTrip] = useState('West Bank & Valley of the Kings')
  const [text, setText] = useState('')

  async function loadReviews() {
    setLoading(true)
    setLoadError(false)
    try {
      const data = await fetchApprovedReviews()
      setReviews(Array.isArray(data) ? (data as RealReview[]) : [])
    } catch (err) {
      console.warn('[ReviewsSection] Error loading reviews:', err)
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let channel: any = null
    let isMounted = true

    loadReviews()

    async function setupRealtime() {
      try {
        const { supabase } = await import('../lib/supabase')
        if (!isMounted) return
        channel = supabase
          .channel('reviews-realtime')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'reviews' }, () => {
            loadReviews()
          })
          .subscribe()
      } catch (err) {
        console.warn('[ReviewsSection] Realtime setup notice:', err)
      }
    }

    const onPageHide = () => {
      if (channel) {
        try {
          channel.unsubscribe()
        } catch {}
        channel = null
      }
    }

    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setupRealtime()
      }
    }

    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('pageshow', onPageShow)
    setupRealtime()

    return () => {
      isMounted = false
      window.removeEventListener('pagehide', onPageHide)
      window.removeEventListener('pageshow', onPageShow)
      onPageHide()
    }
  }, [])

  async function handleSubmitReview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting) return
    const f = new FormData(e.currentTarget)
    if (f.get('website')) return // honeypot
    if (!name.trim() || !text.trim()) return
    setSubmitting(true)

    const matchedCountry = COUNTRIES.find((c) => c.name === country) || { flag: '🌍', name: country }

    const payload = {
      guest_name: name.trim(),
      guest_country: country,
      guest_flag: matchedCountry.flag,
      trip_route: trip.trim() || 'Luxor Tour',
      rating,
      review_text: text.trim(),
    }

    const { supabase } = await import('../lib/supabase')
    const { error } = await supabase.from('reviews').insert([payload])
    setSubmitting(false)

    if (error) {
      setSubmitError(
        lang === 'ar'
          ? 'تعذر إرسال التقييم. يرجى المحاولة مرة أخرى.'
          : 'Your review could not be submitted. Please try again.',
      )
      return
    }

    void loadReviews()
    setModalOpen(false)
    setName('')
    setText('')
    setRating(5)
    setSubmitError('')
    setSubmittedMsg(t('reviews.success'))
    setTimeout(() => setSubmittedMsg(''), 5000)
  }

  // Calculate real rating dynamically
  const totalCount = reviews.length
  const avgRating =
    totalCount > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / totalCount).toFixed(1)
      : null

  return (
    <section className="py-10 sm:py-20 px-4 sm:px-6 bg-paper">
      <div className="mx-auto max-w-[1280px]">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 pb-6 sm:pb-10 border-b border-ink/10">
          <div>
            <p className="label text-nile">{t('reviews.label')}</p>
            <h2 className="mt-1 text-2xl sm:text-4xl lg:text-5xl font-black leading-tight text-ink">
              {t('reviews.heading')}
            </h2>
            <p className="mt-2 text-muted max-w-xl text-xs sm:text-base">
              {t('reviews.sub')}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setSubmitError('')
                  setModalOpen(true)
                }}
                className="pill-nile text-xs font-bold inline-flex items-center gap-2 shadow-md hover:shadow-lg transition-all"
              >
                <Plus className="h-4 w-4" />
                <span>{t('reviews.writeBtn')}</span>
              </button>

              {submittedMsg && (
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-200 animate-in fade-in">
                  ✓ {submittedMsg}
                </span>
              )}
            </div>
          </div>

          {/* Real Dynamic Rating Box (Calculated from actual reviews) */}
          <div className="rounded-3xl bg-sand/70 px-7 py-5 border border-ink/10">
            {avgRating ? (
              <div className="text-left md:text-right rtl:text-right">
                <div className="flex items-center md:justify-end rtl:justify-start gap-1 text-amber-500">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-5 w-5 ${
                        i < Math.round(Number(avgRating))
                          ? 'fill-amber-500 text-amber-500'
                          : 'stroke-amber-500 text-transparent'
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-1 text-2xl font-black text-ink">
                  {avgRating} <span className="text-base text-muted font-bold">/ 5.0</span>
                </p>
                <p className="text-xs font-semibold text-muted">
                  {t('reviews.basedOn').replace('{n}', String(totalCount))}
                </p>
              </div>
            ) : (
              <div className="text-left md:text-right rtl:text-right">
                <p className="text-sm font-bold text-ink">{t('reviews.firstReview')}</p>
                <p className="text-xs text-muted mt-0.5">{t('reviews.shareExperience')}</p>
              </div>
            )}
          </div>
        </div>

        {/* Real Reviews Grid */}
        <div className="mt-12">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="rounded-3xl bg-white p-6 border border-ink/10 shadow-xs animate-pulse space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="size-10 rounded-full bg-sand/80" />
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-24 bg-sand/80 rounded" />
                        <div className="h-2.5 w-16 bg-sand/60 rounded" />
                      </div>
                    </div>
                    <div className="h-4 w-16 bg-sand/80 rounded" />
                  </div>
                  <div className="space-y-2 pt-2">
                    <div className="h-3 w-full bg-sand/60 rounded" />
                    <div className="h-3 w-4/5 bg-sand/60 rounded" />
                    <div className="h-3 w-2/3 bg-sand/60 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="rounded-3xl bg-sand/30 p-12 text-center border border-ink/10">
              <MessageSquareQuote className="mx-auto h-12 w-12 text-amber-500/70 mb-3" />
              <h3 className="text-lg font-bold text-ink">
                {t('reviews.refreshing')}
              </h3>
              <p className="text-xs text-muted max-w-md mx-auto mt-1">
                {t('reviews.refreshingSub')}
              </p>
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-3xl bg-sand/30 p-12 text-center border border-ink/10">
              <MessageSquareQuote className="mx-auto h-12 w-12 text-muted/40 mb-3" />
              <h3 className="text-lg font-bold text-ink">{t('reviews.empty')}</h3>
              <p className="text-xs text-muted max-w-md mx-auto mt-1">
                {t('reviews.emptySub')}
              </p>
            </div>
          ) : (
            <>
              <div
                className={`gap-6 ${
                  reviews.length > 1
                    ? 'flex overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pb-4 sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-2 lg:grid-cols-3'
                    : 'grid sm:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {reviews.map((r) => (
                  <article
                    key={r.id}
                    className={`flex flex-col justify-between rounded-3xl bg-sand/40 p-6 border border-ink/10 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-xl hover:bg-white hover:-translate-y-1 ${
                      reviews.length > 1
                        ? 'w-[85vw] sm:w-auto max-w-[340px] sm:max-w-none shrink-0 sm:shrink snap-start'
                        : ''
                    }`}
                  >
                    <div>
                      {/* Rating & Flag */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center text-amber-500">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`h-4 w-4 ${
                                i < r.rating
                                  ? 'fill-amber-500 text-amber-500'
                                  : 'text-sand stroke-ink/20'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xl" title={r.guest_country}>
                          {r.guest_flag}
                        </span>
                      </div>

                      {/* Review Text */}
                      <p className="mt-4 text-sm text-ink/80 leading-relaxed italic">
                        "{r.review_text}"
                      </p>
                    </div>

                    {/* Author & Route */}
                    <div className="mt-6 pt-4 border-t border-ink/10">
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-bold text-sm text-ink">{r.guest_name}</h4>
                        {r.is_verified && (
                          <span title="Verified Traveler" className="inline-flex">
                            <CheckCircle className="h-3.5 w-3.5 text-nile shrink-0" />
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted font-medium">
                        {r.guest_country} · {r.created_at ? new Date(r.created_at).toLocaleDateString() : 'Recent'}
                      </p>
                      <span className="mt-2 inline-block rounded-md bg-nile/10 px-2 py-0.5 text-[11px] font-semibold text-nile">
                        {r.trip_route}
                      </span>
                    </div>
                  </article>
                ))}
              </div>

              {reviews.length > 1 && (
                <div className="mt-3 flex sm:hidden items-center justify-center gap-1 text-[11px] font-semibold text-muted">
                  <span>↔ Swipe to view more reviews</span>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Write a Review Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
          <div className="flex min-h-full items-center justify-center">
            <div className="relative my-auto w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-ink/10 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-ink/10">
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-nile/10 text-nile">
                  <MessageSquareQuote className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="break-words text-lg font-black text-ink sm:text-xl">{t('reviews.modalTitle')}</h3>
                  <p className="text-xs text-muted">{t('reviews.modalSub')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink transition-colors"
                aria-label={t('reviews.cancel')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="mt-6 space-y-4">
              <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" />
                {submitError && (
                  <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
                    {submitError}
                  </p>
                )}
              {/* Star Rating Picker */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1.5">
                  {t('reviews.rating')}
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center p-1 transition-transform hover:scale-110 focus:outline-none"
                      aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
                    >
                      <Star
                        className={`h-7 w-7 ${
                          star <= rating
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-sand stroke-ink/30'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-ink ml-2 rtl:mr-2 rtl:ml-0">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                  {t('reviews.yourName')}
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. David Miller"
                  className="field"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                    {t('reviews.yourCountry')}
                  </label>
                  <CountrySelect value={country} onChange={setCountry} />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                    {t('reviews.routeTaken')}
                  </label>
                  <input
                    value={trip}
                    onChange={(e) => setTrip(e.target.value)}
                    placeholder="e.g. West Bank & Hatshepsut"
                    className="field text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-1">
                  {t('reviews.reviewText')}
                </label>
                <textarea
                  required
                  rows={4}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={t('reviews.reviewPlaceholder')}
                  className="field text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-ink/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="pill-white text-xs"
                >
                  {t('reviews.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="pill-nile text-xs font-bold shadow-md hover:shadow-lg"
                >
                  {submitting ? t('reviews.submitting') : t('reviews.submit')}
                </button>
              </div>
            </form>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
