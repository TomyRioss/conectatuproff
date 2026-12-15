import { BadgeCheck, CalendarCheck, MessageSquare, Star } from "lucide-react"

const STATS = [
  { label: "Consultas", value: "24", icon: MessageSquare },
  { label: "Citas", value: "9", icon: CalendarCheck },
  { label: "Reseñas", value: "4,9", icon: Star },
]

const REQUESTS = [
  { initials: "ML", name: "Martina L.", detail: "Consulta de presupuesto", when: "Hace 5 min" },
  { initials: "JR", name: "Julián R.", detail: "Cita el jueves, 10:00", when: "Hace 1 h" },
]

export function ProDashboardPreview() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none" aria-hidden="true">
      <div className="rounded-2xl bg-white p-5 shadow-xl sm:p-6 lg:pb-16">
        <span className="mb-3 inline-block rounded-full border border-gray-200 bg-brand-bg px-2.5 py-1 text-sm font-medium text-brand-gray">
          Vista de ejemplo
        </span>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-dark text-base font-semibold text-white">
            TP
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-base font-semibold leading-tight text-brand-dark">
              Tu perfil profesional
              <BadgeCheck size={18} className="shrink-0 fill-brand-green text-white" />
            </p>
            <p className="text-sm text-brand-gray">Así se ve tu panel</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
          {STATS.map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-xl border border-gray-200 bg-brand-bg p-3">
              <Icon size={16} className="text-brand-dark" />
              <p className="mt-2 text-2xl font-bold leading-none text-brand-dark">{value}</p>
              <p className="mt-1 text-sm text-brand-gray">{label}</p>
            </div>
          ))}
        </div>

        <ul className="mt-5 divide-y divide-gray-200">
          {REQUESTS.map((r) => (
            <li key={r.name} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-bg text-sm font-semibold text-brand-dark">
                {r.initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-brand-dark">{r.name}</span>
                <span className="block truncate text-sm text-brand-gray">{r.detail}</span>
              </span>
              <span className="shrink-0 text-sm text-brand-gray">{r.when}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-2xl bg-brand-dark p-4 text-white shadow-lg lg:absolute lg:-bottom-5 lg:-left-8 lg:mt-0 lg:w-72">
        <div className="flex shrink-0 gap-0.5 text-brand-green">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} size={14} className="fill-current" />
          ))}
        </div>
        <p className="text-sm leading-snug">Nueva reseña: &ldquo;Excelente atención&rdquo;</p>
      </div>
    </div>
  )
}
