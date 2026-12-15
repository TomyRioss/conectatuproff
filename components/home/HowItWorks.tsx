import Link from "next/link"
import { Search, CalendarCheck, CheckCircle2, ArrowRight } from "lucide-react"

const STEPS = [
  {
    number: "1",
    icon: Search,
    title: "Elegí al profesional",
    description:
      "Buscá por servicio, barrio y disponibilidad. Leé reseñas de otros clientes y elegí el que mejor se adapte a vos.",
    marker: "bg-brand-green",
    line: "from-brand-green to-brand-violet",
  },
  {
    number: "2",
    icon: CalendarCheck,
    title: "Coordiná el servicio",
    description:
      "Solicitá un turno o hacé una consulta directamente desde el perfil. Recibís confirmación por email al instante.",
    marker: "bg-brand-violet",
    line: "from-brand-violet to-brand-dark",
  },
  {
    number: "3",
    icon: CheckCircle2,
    title: "Servicio completado",
    description:
      "El profesional se presenta, hace su trabajo y vos dejás una reseña para ayudar a la comunidad.",
    marker: "bg-brand-dark",
    line: "",
  },
]

export default function HowItWorks() {
  return (
    <section id="como-funciona" className="py-16 md:py-20 px-4 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12 md:mb-14">
          <p className="text-brand-gray text-sm font-medium uppercase tracking-wider mb-2">
            Simple y rápido
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-brand-dark">
            ¿Cómo funciona?
          </h2>
          <p className="text-brand-gray mt-4 max-w-lg mx-auto">
            Conectamos clientes con profesionales en tres pasos simples.
            Sin complicaciones.
          </p>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 md:gap-0">
          {STEPS.map((step) => (
            <StepItem key={step.number} step={step} />
          ))}
        </ol>

        <div className="mt-12 md:mt-14 flex justify-center">
          <Link
            href="/buscar"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-violet px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-brand-violet/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark"
          >
            Buscá un profesional
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}

type Step = (typeof STEPS)[0]

function StepItem({ step }: { step: Step }) {
  return (
    <li className="flex gap-4 md:flex-col md:gap-6">
      {/* Riel: marcador numerado + conector hacia el siguiente paso */}
      <div className="flex flex-col items-center md:flex-row">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-[family-name:var(--font-display)] text-xl font-bold text-white ${step.marker}`}
        >
          {step.number}
        </span>
        {step.line && (
          <span
            aria-hidden="true"
            className={`my-2 min-h-8 w-0.5 flex-1 rounded-full bg-gradient-to-b ${step.line} md:mx-4 md:my-0 md:h-0.5 md:min-h-0 md:w-auto md:bg-gradient-to-r`}
          />
        )}
      </div>

      <div className="flex-1 pb-8 md:pb-0 md:pr-6">
        <div className="rounded-2xl border border-gray-200 bg-brand-bg p-6 h-full">
          <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-gray-200 text-brand-dark">
            <step.icon className="h-5 w-5" strokeWidth={2.25} />
          </div>
          <h3 className="mb-2 text-lg font-semibold text-brand-dark">
            {step.title}
          </h3>
          <p className="text-sm leading-relaxed text-brand-gray">
            {step.description}
          </p>
        </div>
      </div>
    </li>
  )
}
