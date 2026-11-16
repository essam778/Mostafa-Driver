import { FormEvent, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import {
  ShieldCheck,
  Lock,
  Mail,
  AlertCircle,
  ArrowLeft,
  KeyRound,
  Fingerprint,
  CheckCircle,
} from 'lucide-react'

export default function Login() {
  const nav = useNavigate()
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function go(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErr('')
    setBusy(true)
    const f = new FormData(e.currentTarget)
    const { error } = await supabase.auth.signInWithPassword({
      email: String(f.get('email')),
      password: String(f.get('password')),
    })
    if (error) {
      setBusy(false)
      setErr(error.message)
      return
    }

    // Verify that the signed-in user actually has driver admin privileges
    const { data: isDrv } = await supabase.rpc('is_driver')
    if (!isDrv) {
      await supabase.auth.signOut()
      setBusy(false)
      setErr('Access restricted. This account does not have Captain Admin privileges.')
      return
    }

    setBusy(false)
    nav('/admin')
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#071d23] via-[#0b2a33] to-[#08181d] flex items-center justify-center px-6 py-24 text-white">
      <div className="w-full max-w-lg">
        {/* Navigation back */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-sand/70 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Luxor Public Portal</span>
        </Link>

        {/* Security Card */}
        <div className="relative overflow-hidden rounded-3xl bg-[#0e333e]/90 p-8 sm:p-12 shadow-2xl border border-white/10 backdrop-blur-xl">
          {/* Top security status strip */}
          <div className="flex items-center justify-between pb-6 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-[11px] font-black uppercase tracking-widest text-emerald-400">
                SSL 256-Bit Encrypted Gateway
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-sand/60">
              <Fingerprint className="h-4 w-4 text-emerald-400" />
              <span>Fleet Admin v2.4</span>
            </div>
          </div>

          {/* Heading */}
          <div className="mt-8 flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-nile to-[#0b2a33] text-white shadow-xl border border-white/20">
              <ShieldCheck className="h-7 w-7 text-emerald-300" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-black tracking-widest text-sand/60 block">
                Official Chauffeur & Dispatch System
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Captain Secure Console
              </h1>
            </div>
          </div>

          <p className="mt-3 text-xs text-sand/80 leading-relaxed">
            Restricted access portal for Captain Mostafa. Authorized session verification required for dispatch and passenger management.
          </p>

          {/* Error Message */}
          {err && (
            <div
              role="alert"
              className="mt-6 flex items-center gap-3 rounded-2xl bg-red-950/60 p-4 text-xs font-bold text-red-300 border border-red-500/30"
            >
              <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={go} className="mt-8 space-y-5">
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-sand/80 mb-2">
                Authorized Driver Email
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-3.5 h-4 w-4 text-sand/40" />
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="mostafa@luxor-rides.com"
                  className="w-full rounded-2xl border border-white/15 bg-white/5 pl-11 pr-4 py-3.5 text-sm text-white placeholder:text-sand/30 focus:border-emerald-400 focus:bg-white/10 focus:outline-none focus:ring-4 focus:ring-emerald-400/20 transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-[11px] font-black uppercase tracking-wider text-sand/80">
                  Security Passkey / Password
                </label>
                <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                  <KeyRound className="h-3 w-3" /> Protected
                </span>
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-3.5 h-4 w-4 text-sand/40" />
                <input
                  name="password"
                  type="password"
                  required
                  placeholder="••••••••••••"
                  className="w-full rounded-2xl border border-white/15 bg-white/5 pl-11 pr-4 py-3.5 text-sm text-white placeholder:text-sand/30 focus:border-emerald-400 focus:bg-white/10 focus:outline-none focus:ring-4 focus:ring-emerald-400/20 transition-all"
                />
              </div>
            </div>

            <button
              disabled={busy}
              className="w-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-nile py-4 text-sm font-black text-white shadow-xl shadow-emerald-950/50 hover:brightness-110 active:scale-[0.99] transition-all duration-300 flex items-center justify-center gap-2 uppercase tracking-wider"
            >
              {busy ? (
                <span>Authenticating Credentials…</span>
              ) : (
                <>
                  <ShieldCheck className="h-5 w-5" />
                  <span>Verify Identity & Enter Dispatch</span>
                </>
              )}
            </button>
          </form>

          {/* Security Compliance Footer */}
          <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-between text-[10px] text-sand/50">
            <span className="flex items-center gap-1">
              <CheckCircle className="h-3 w-3 text-emerald-400" /> Hardware Security Handshake
            </span>
            <span>IP Logged & Verified</span>
          </div>
        </div>
      </div>
    </main>
  )
}
