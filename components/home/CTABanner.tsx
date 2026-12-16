import Link from "next/link"
import { ProWeekAgenda } from "./ProWeekAgenda"

export default function CTABanner() {
  return (
    <section id="para-profesionales" className="bg-brand-bg px-4 pt-16 md:pt-20">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
          <h2 className="font-[family-name:var(--font-display)] text-[2.125rem] font-bold leading-[1.08] tracking-tight text-brand-dark text-balance sm:text-5xl lg:text-[3.5rem]">
            ¿Sos profesional? Llená los huecos de tu agenda.
          </h2>

          <div>
            <p className="max-w-prose text-base leading-relaxed text-brand-dark text-pretty sm:text-lg">
              Publicá tus servicios y tus horarios. Quien busca en CABA y GBA te encuentra y te pide un turno.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
              {/* Texto oscuro: blanco sobre brand-green no llega a contraste AA */}
              <Link
                href="/profesional/login"
                className="flex min-h-13 items-center justify-center rounded-xl bg-brand-green px-7 text-base font-semibold text-brand-dark transition-colors hover:bg-brand-green/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark motion-reduce:transition-none"
              >
                Crear perfil gratis
              </Link>
              <Link
                href="#como-funciona"
                className="flex min-h-11 items-center justify-center rounded text-base font-medium text-brand-dark underline decoration-brand-dark/40 underline-offset-4 transition-colors hover:decoration-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark motion-reduce:transition-none"
              >
                Ver cómo funciona
              </Link>
            </div>
          </div>
        </div>

        {/* La agenda apoya en el footer: la semana sigue */}
        <div className="mt-10 md:mt-14">
          <ProWeekAgenda />
        </div>
      </div>
    </section>
  )
}
