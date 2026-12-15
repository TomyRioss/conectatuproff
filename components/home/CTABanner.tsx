import Link from "next/link"
import { ArrowRight, Check } from "lucide-react"
import { ProDashboardPreview } from "./ProDashboardPreview"

const BENEFITS = [
  "Perfil completo gratis para siempre",
  "Primer mes Premium sin costo",
  "Aparecé en búsquedas de CABA y GBA",
]

export default function CTABanner() {
  return (
    <section id="para-profesionales" className="bg-white px-4 pb-6 sm:pb-10">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-2xl bg-brand-violet px-6 py-12 shadow-lg sm:px-10 lg:px-14 lg:py-16">
        <div className="relative z-10 grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="mb-5 font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-white text-balance sm:text-4xl lg:text-[2.75rem]">
              ¿Sos profesional? Ofrecé tus servicios.
            </h2>

            <p className="mb-8 max-w-md leading-relaxed text-white">
              Unite a cientos de profesionales que ya usan Conecta Tu Proff para
              llegar a clientes en su zona. Sin costos de entrada.
            </p>

            <ul className="mb-10 space-y-3">
              {BENEFITS.map((b) => (
                <li key={b} className="flex items-center gap-3 text-sm text-white">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white">
                    <Check size={12} strokeWidth={3} className="text-brand-dark" />
                  </span>
                  {b}
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
              <Link
                href="/profesional/login"
                className="flex items-center justify-center gap-2 rounded-xl bg-brand-green px-6 py-3 text-sm font-semibold text-brand-dark transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-violet"
              >
                Crear perfil gratis
                <ArrowRight size={16} />
              </Link>
              <Link
                href="#como-funciona"
                className="text-center text-sm font-medium text-white underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Ver cómo funciona
              </Link>
            </div>
          </div>

          <div>
            <ProDashboardPreview />
          </div>
        </div>
      </div>
    </section>
  )
}
