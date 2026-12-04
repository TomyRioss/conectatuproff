import Link from "next/link"
import { Briefcase, MapPin, Search } from "lucide-react"

// Dos acciones (profesional / cliente), sin verde: el header ya muestra el CTA
// verde de la vista ("Busca ahora"). Mismo alto (h-11), lado a lado.
const BTN =
  "inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-[13px] font-semibold sm:gap-2 sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:flex-none sm:px-5"
export default function FooterBrand() {
  return (
    <div className="max-w-md lg:max-w-none">
      <p className="font-display text-2xl font-bold tracking-[-0.02em]">
        Conecta<span className="text-brand-violet">Tu</span>Proff
      </p>
      <p className="mt-3 max-w-[38ch] text-sm leading-relaxed text-white/70">
        Marketplace de profesionales en CABA y GBA. Bienestar, oficios y más.
      </p>
      <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/70">
        <MapPin size={14} className="text-brand-green" aria-hidden />
        CABA y GBA · Argentina
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/register/profesional"
          className={`${BTN} bg-brand-violet text-white hover:opacity-90`}
        >
          <Briefcase size={16} className="shrink-0" aria-hidden />
          Publicá tu servicio
        </Link>
        <Link
          href="/buscar"
          className={`${BTN} border border-white/60 text-white hover:border-white hover:bg-white/10`}
        >
          <Search size={16} className="shrink-0" aria-hidden />
          Buscá un profesional
        </Link>
      </div>
    </div>
  )
}
