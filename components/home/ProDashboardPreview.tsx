import { BadgeCheck, CalendarCheck, MapPin, MessageSquare, Star } from "lucide-react"

const SERVICES = ["Instalaciones", "Tableros", "Urgencias"]

const INCOMING = [
  { icon: MessageSquare, who: "Martina L.", what: "Pidió un presupuesto", when: "5 min" },
  { icon: CalendarCheck, who: "Julián R.", what: "Reservó jueves 10:00", when: "1 h" },
  { icon: Star, who: "Carla M.", what: "Te dejó 5 estrellas", when: "Ayer" },
]

/** Ejemplo ilustrativo: perfil público tal como lo ve un cliente + lo que le llega al profesional. */
export function ProDashboardPreview() {
  return (
    <figure className="relative mx-auto w-full max-w-sm sm:max-w-md lg:mr-0">
      {/* Halo verde que ancla la tarjeta al fondo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-6 top-10 bottom-10 rounded-full bg-brand-green/25 blur-3xl"
      />

      <div
        aria-hidden="true"
        className="relative overflow-hidden rounded-3xl bg-white shadow-[0_24px_48px_-16px_color-mix(in_oklab,var(--color-brand-dark)_55%,transparent)] ring-1 ring-black/5"
      >
        {/* Perfil público */}
        <div className="p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-violet font-[family-name:var(--font-display)] text-lg font-bold text-white">
              SR
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-[family-name:var(--font-display)] text-lg font-bold leading-tight text-brand-dark">
                Sofía Ramírez
                <BadgeCheck size={18} className="shrink-0 fill-brand-green text-white" />
              </p>
              <p className="mt-0.5 text-sm text-brand-gray">Electricista matriculada</p>
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-brand-dark">
                <span className="flex items-center gap-1">
                  <Star size={14} className="fill-brand-dark text-brand-dark" />
                  <span className="font-semibold tabular-nums">4,9</span>
                  <span className="text-brand-gray">(32)</span>
                </span>
                <span className="flex items-center gap-1 text-brand-gray">
                  <MapPin size={14} className="shrink-0" />
                  Palermo, CABA
                </span>
              </p>
            </div>
          </div>

          <ul className="mt-4 flex flex-wrap gap-1.5">
            {SERVICES.map((s) => (
              <li
                key={s}
                className="rounded-full border border-gray-200 bg-brand-bg px-2.5 py-1 text-sm text-brand-dark"
              >
                {s}
              </li>
            ))}
          </ul>
        </div>

        {/* Lo que le llega al profesional */}
        <div className="bg-brand-dark px-5 pb-5 pt-4 text-white sm:px-6">
          <p className="mb-3 text-sm text-white/75">Te llega a vos</p>
          <ul className="space-y-3">
            {INCOMING.map(({ icon: Icon, who, what, when }) => (
              <li key={who} className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-brand-green">
                  <Icon size={16} />
                </span>
                <p className="min-w-0 flex-1 text-sm leading-snug">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-semibold">{who}</span>
                    <span className="shrink-0 tabular-nums text-white/70">{when}</span>
                  </span>
                  <span className="block truncate text-white/80">{what}</span>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <figcaption className="relative mt-4 text-center text-sm text-white lg:text-left">
        Perfil de ejemplo: así te ven los clientes cuando buscan en tu zona.
      </figcaption>
    </figure>
  )
}
