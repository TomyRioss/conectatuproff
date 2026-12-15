import type { HowItWorksStepData } from "@/components/home/how-it-works-steps"

type Props = {
  step: HowItWorksStepData
  isLast: boolean
}

/**
 * Un paso del recorrido.
 * Mobile (375): línea de tiempo vertical, marcador a la izquierda y card a la derecha.
 * Desktop (md+): marcador centrado sobre la card; el riel horizontal lo dibuja el padre.
 */
export default function HowItWorksStep({ step, isLast }: Props) {
  const Icon = step.icon

  return (
    <li
      className={`group relative grid grid-cols-[3rem_1fr] gap-4 md:flex md:flex-col md:items-center md:gap-0 ${
        isLast ? "" : "pb-6 md:pb-0"
      }`}
    >
      {/* Segmento vertical mobile: del borde inferior del marcador al siguiente paso */}
      {!isLast && (
        <span
          aria-hidden="true"
          className={`absolute left-6 top-14 bottom-2 w-0.5 -translate-x-1/2 rounded-full bg-linear-to-b md:hidden ${step.segment}`}
        />
      )}

      <span
        className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-[family-name:var(--font-display)] text-xl font-bold text-white ring-4 ring-white transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100 md:h-14 md:w-14 md:text-2xl ${step.marker}`}
      >
        <span className="sr-only">Paso </span>
        {step.number}
      </span>

      {/* Conector corto desktop entre marcador y card */}
      <span aria-hidden="true" className="hidden h-5 w-px shrink-0 bg-gray-300 md:block" />

      <div
        className={`flex w-full flex-col rounded-2xl md:flex-1 border p-6 transition-[translate,box-shadow] duration-300 ease-out group-hover:-translate-y-1 group-hover:shadow-lg group-hover:shadow-brand-dark/10 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 md:items-center md:px-7 md:py-8 md:text-center ${step.card}`}
      >
        <div
          className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl md:mb-5 md:h-12 md:w-12 ${step.iconTile}`}
        >
          <Icon className="h-5 w-5 md:h-6 md:w-6" strokeWidth={2.25} aria-hidden="true" />
        </div>
        <h3 className={`mb-2 text-lg font-semibold ${step.titleColor}`}>{step.title}</h3>
        <p className={`text-sm leading-relaxed text-pretty ${step.descriptionColor}`}>
          {step.description}
        </p>
      </div>
    </li>
  )
}
