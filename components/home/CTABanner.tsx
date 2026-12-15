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
      <div className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-3xl bg-brand-violet px-6 py-12 shadow-[0_30px_60px_-30px_color-mix(in_oklab,var(--color-brand-dark)_60%,transparent)] sm:px-10 sm:py-14 lg:px-14 lg:py-16">
        {/* Profundidad: oscurece hacia abajo-derecha, luz suave arriba-izquierda, textura de puntos */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-linear-150 from-transparent from-35% to-brand-dark/55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(90%_70%_at_0%_0%,color-mix(in_oklab,white_10%,transparent),transparent_60%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(color-mix(in_oklab,white_14%,transparent)_1px,transparent_1.5px)] bg-size-[20px_20px] mask-[linear-gradient(to_left,black,transparent_70%)]"
        />

        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1fr_minmax(0,28rem)] lg:gap-16">
          <div className="max-w-xl">
            <h2 className="font-[family-name:var(--font-display)] text-[2rem] font-bold leading-[1.08] tracking-tight text-white text-balance sm:text-5xl">
              <span className="block">¿Sos profesional?</span>
              <span className="block">Ofrecé tus servicios.</span>
            </h2>

            <p className="mt-5 max-w-lg text-base leading-relaxed text-white sm:text-lg">
              Unite a cientos de profesionales que ya usan Conecta Tu Proff para
              llegar a clientes en su zona. Sin costos de entrada.
            </p>

            <ul className="mt-7 space-y-2.5">
              {BENEFITS.map((b) => (
                <li key={b} className="flex items-center gap-3 text-sm text-white sm:text-base">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30">
                    <Check size={14} strokeWidth={3} className="text-white" />
                  </span>
                  {b}
                </li>
              ))}
            </ul>

            <div className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
              <Link
                href="/profesional/login"
                className="group flex items-center justify-center gap-2 rounded-xl bg-brand-green px-7 py-3.5 text-base font-semibold text-white shadow-[0_10px_24px_-10px_color-mix(in_oklab,var(--color-brand-dark)_70%,transparent)] transition-[transform,opacity] hover:opacity-95 active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-violet"
              >
                Crear perfil gratis
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="#como-funciona"
                className="rounded text-center text-base font-medium text-white underline decoration-white/50 underline-offset-4 transition-colors hover:decoration-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Ver cómo funciona
              </Link>
            </div>
          </div>

          <ProDashboardPreview />
        </div>
      </div>
    </section>
  )
}
