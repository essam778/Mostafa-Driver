import { Link } from 'react-router-dom'
import {
  Car,
  MessageCircle,
  Phone,
  MapPin,
  ShieldCheck,
  Snowflake,
  Banknote,
  Clock,
  Lock,
  ArrowUp,
} from 'lucide-react'

export default function Footer({ phone = '201000000000' }: { phone?: string }) {
  const cleanPhone = phone.replace(/\D/g, '')

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer className="bg-gradient-to-b from-[#0b2a33] to-[#06171b] text-sand pt-10 sm:pt-16 pb-8 sm:pb-12 border-t border-white/10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        {/* Main Footer Links */}
        <div className="grid gap-8 sm:gap-12 pb-8 sm:pb-12 lg:grid-cols-12">
          {/* Brand & Mission */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-nile text-white shadow-md">
                <Car className="h-6 w-6" />
              </div>
              <span className="text-2xl font-black text-white tracking-tight">Ride Luxor</span>
            </div>

            <p className="text-sm text-sand/80 max-w-sm leading-relaxed">
              Upper Egypt’s premier private chauffeur and sightseeing service. Reliable, punctual door-to-door journeys connecting Luxor, the ancient West Bank, Aswan, Hurghada, and Cairo.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={`https://wa.me/${cleanPhone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600 transition-all shadow-md"
              >
                <MessageCircle className="h-4 w-4 fill-white" />
                <span>Chat on WhatsApp</span>
              </a>

              <a
                href={`tel:${cleanPhone}`}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20 transition-all border border-white/15"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Call Directly</span>
              </a>
            </div>
          </div>

          {/* Popular Routes */}
          <div className="hidden sm:block lg:col-span-4 space-y-3">
            <h5 className="text-xs font-black uppercase tracking-wider text-white">Popular Excursions</h5>
            <ul className="space-y-2 text-xs text-sand/80">
              <li>
                <a href="#trips" className="hover:text-white transition-colors">
                  Valley of the Kings & Hatshepsut Full Day
                </a>
              </li>
              <li>
                <a href="#trips" className="hover:text-white transition-colors">
                  Karnak & Luxor East Bank Temples
                </a>
              </li>
              <li>
                <a href="#trips" className="hover:text-white transition-colors">
                  Luxor to Aswan via Edfu & Kom Ombo Temples
                </a>
              </li>
              <li>
                <a href="#trips" className="hover:text-white transition-colors">
                  Luxor to Hurghada & El Gouna Red Sea Resorts
                </a>
              </li>
              <li>
                <a href="#trips" className="hover:text-white transition-colors">
                  Luxor to Cairo / Giza Pyramids Express
                </a>
              </li>
              <li>
                <a href="#trips" className="hover:text-white transition-colors">
                  Dendera (Hathor) & Abydos Day Trip
                </a>
              </li>
              <li>
                <a href="#trips" className="hover:text-white transition-colors">
                  Luxor Airport (LXR) Door-to-Door Transfers
                </a>
              </li>
            </ul>
          </div>

          {/* Quick Navigation & Traveler portal */}
          <div className="hidden sm:block lg:col-span-3 space-y-3">
            <h5 className="text-xs font-black uppercase tracking-wider text-white">Traveler Navigation</h5>
            <ul className="space-y-2 text-xs text-sand/80">
              <li>
                <a href="#book" className="hover:text-white transition-colors">
                  Request a Private Ride
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-white transition-colors">
                  Meet Captain Mostafa
                </a>
              </li>
              <li>
                <a href="#reviews" className="hover:text-white transition-colors">
                  Traveler Reviews
                </a>
              </li>
              <li>
                <Link to="/my-trips" className="hover:text-white transition-colors">
                  My Bookings Hub
                </Link>
              </li>
              <li>
                <Link to="/auth" className="hover:text-white transition-colors">
                  Sign In / Register
                </Link>
              </li>
            </ul>

            <div className="pt-3">
              <div className="flex items-center gap-1.5 text-xs text-sand/60">
                <MapPin className="h-3.5 w-3.5 text-nile" />
                <span>Base: Luxor, Nile Valley, Egypt</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-sand/50">
          <p>© {new Date().getFullYear()} Ride Luxor. Private Chauffeur & Tour Service. All rights reserved.</p>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <button
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 text-sand/70 hover:text-white transition-colors"
            >
              <span>Back to Top</span>
              <ArrowUp className="h-3.5 w-3.5" />
            </button>

            {/* Subtle, discreet link for Captain Admin */}
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 text-[11px] text-sand/40 hover:text-sand/80 transition-colors"
              title="Admin & Fleet Portal"
            >
              <Lock className="h-3 w-3" />
              <span>Admin Access</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

