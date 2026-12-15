import Link from "next/link"
import { ArrowRight } from "lucide-react"
import HowItWorksStep from "@/components/home/HowItWorksStep"
import { HOW_IT_WORKS_STEPS } from "@/components/home/how-it-works-steps"

export default function HowItWorks() {
  return (
    <section id="como-funciona" className="py-16 md:py-20 px-4 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12 md:mb-16">
          <p className="text-brand-gray text-sm font-medium uppercase tracking-wider mb-2">
            Simple y rápido
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-brand-dark text-balance">
            ¿Cómo funciona?
          </h2>
          <p className="text-brand-gray mt-4 max-w-lg mx-auto text-pretty">
            Conectamos clientes con profesionales en tres pasos simples.
            Sin complicaciones.
          </p>
        </div>

        <div className="relative mx-auto max-w-5xl">
          {/* Riel desktop: une el centro del marcador 1 con el centro del 3.
              Columnas de igual ancho con gap-6 (1.5rem): centro de la columna
              externa = (100% - 3rem) / 6. Marcador de 3.5rem -> centro a 1.75rem. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-7 left-[calc((100%-3rem)/6)] right-[calc((100%-3rem)/6)] hidden h-0.5 -translate-y-1/2 rounded-full bg-linear-to-r from-brand-green via-brand-violet to-brand-dark md:block"
          />

          <ol className="relative grid grid-cols-1 md:grid-cols-3 md:gap-6">
            {HOW_IT_WORKS_STEPS.map((step, index) => (
              <HowItWorksStep
                key={step.number}
                step={step}
                isLast={index === HOW_IT_WORKS_STEPS.length - 1}
              />
            ))}
          </ol>
        </div>

        <div className="mt-12 md:mt-14 flex justify-center">
          <Link
            href="/buscar"
            className="group inline-flex items-center gap-2 rounded-xl bg-brand-violet px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-brand-violet/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
          >
            Buscá un profesional
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </section>
  )
}
