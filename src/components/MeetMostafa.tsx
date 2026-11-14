import { ShieldCheck, Snowflake, ThumbsUp, HeartHandshake, PhoneCall } from 'lucide-react'
import { DriverProfile } from '../lib/supabase'

interface MeetMostafaProps {
  driverProfile?: DriverProfile | null
}

export default function MeetMostafa({ driverProfile }: MeetMostafaProps) {
  const photo = driverProfile?.photo_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=80'
  const name = driverProfile?.name || 'Captain Mostafa'
  const years = driverProfile?.experience_years || 12
  const car = driverProfile?.car_model || 'Modern Air-Conditioned Vehicle (Cold Water & Chargers)'
  const bio = driverProfile?.bio ||
    '"Ahlan wa sahlan! Welcome to my hometown. Visiting Egypt should feel magical, relaxing, and completely safe. When you book a ride with me, you get a clean modern car, honest upfront pricing in cash, and absolute respect for your pace. No forced stops at tourist souvenir shops—only the real Egypt, exactly the way you want to see it."'
  const phone = driverProfile?.phone || '201000000000'

  return (
    <section className="bg-sand/70 py-12 sm:py-24 px-4 sm:px-6 border-y border-ink/10">
      <div className="mx-auto max-w-[1280px]">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          
          {/* Mostafa Profile Image */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-sm overflow-hidden rounded-3xl bg-ink shadow-xl">
              <img
                src={photo}
                alt={`${name} - Private Tourist Driver in Luxor`}
                className="h-64 sm:h-[420px] w-full object-cover object-top transition-transform duration-700 hover:scale-105"
                loading="lazy"
                decoding="async"
                width="900"
                height="420"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <span className="inline-block rounded-full bg-nile px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Your Host & Captain
                </span>
                <h3 className="mt-1 text-2xl sm:text-3xl font-black">{name}</h3>
                <p className="text-xs text-sand/80">Born & Raised in Luxor · {years}+ Years Experience</p>
              </div>
            </div>
          </div>

          {/* Story & Philosophy */}
          <div className="lg:col-span-7">
            <p className="label text-nile">Authentic Egyptian Hospitality</p>
            <h2 className="mt-1.5 text-2xl sm:text-4xl lg:text-5xl font-black leading-tight tracking-tight text-ink">
              Travel Luxor with a trusted local friend.
            </h2>

            <p className="mt-3 sm:mt-5 text-xs sm:text-base text-muted leading-relaxed">
              {bio}
            </p>

            {/* Feature Grid */}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-2.5 rounded-2xl bg-white/80 p-3.5 border border-ink/10">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-nile/10 text-nile">
                  <Snowflake className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-ink">Cold Air Conditioning</h4>
                  <p className="text-[11px] text-muted mt-0.5">{car}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl bg-white/80 p-3.5 border border-ink/10">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-nile/10 text-nile">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-ink">Official Tourism License</h4>
                  <p className="text-[11px] text-muted mt-0.5">Police & checkpoint clearance across Egypt.</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl bg-white/80 p-3.5 border border-ink/10">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-nile/10 text-nile">
                  <ThumbsUp className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-ink">Zero Commission Traps</h4>
                  <p className="text-[11px] text-muted mt-0.5">No forced detours to souvenir bazaars.</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl bg-white/80 p-3.5 border border-ink/10">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-nile/10 text-nile">
                  <HeartHandshake className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-ink">Pay Cash on Dropoff</h4>
                  <p className="text-[11px] text-muted mt-0.5">Pay in EGP cash at drop-off. Converted prices are daily estimates.</p>
                </div>
              </div>
            </div>

            {/* Quick Contact CTA */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a href="#book" className="pill-nile text-xs sm:text-sm py-2.5 px-6">
                Book with Mostafa
              </a>
              <a
                href={`https://wa.me/${phone.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-ink/20 bg-white px-5 py-2.5 text-xs sm:text-sm font-bold text-ink hover:bg-sand transition-colors"
              >
                <PhoneCall className="h-3.5 w-3.5 text-emerald-600" />
                <span>WhatsApp Mostafa</span>
              </a>
            </div>

          </div>

        </div>
      </div>
    </section>
  )
}
