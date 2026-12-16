import { cn } from "@/lib/utils"
import { AGENDA_FIRST_HOUR, AGENDA_LAST_HOUR, WEEK_EXAMPLES, type WeekExample, type WeekSlot } from "./pro-week-examples"

const HOURS = Array.from({ length: AGENDA_LAST_HOUR - AGENDA_FIRST_HOUR }, (_, i) => AGENDA_FIRST_HOUR + i)

// Gutter de horas + días. Mobile muestra jueves y viernes; sm suma miércoles; lg, la semana completa.
const COLUMNS =
  "grid grid-cols-[2.75rem_repeat(2,minmax(0,1fr))] sm:grid-cols-[3.5rem_repeat(3,minmax(0,1fr))] lg:grid-cols-[4rem_repeat(6,minmax(0,1fr))]"
const DAY_VISIBILITY = ["hidden lg:block", "hidden lg:block", "hidden sm:block", "", "", "hidden lg:block"]

function Slot({ slot }: { slot: WeekSlot }) {
  const { start, hours, booking } = slot
  return (
    <li
      className="absolute inset-x-1 py-0.5 sm:inset-x-1.5"
      style={{
        top: `calc(var(--hour) * ${start - AGENDA_FIRST_HOUR})`,
        height: `calc(var(--hour) * ${hours})`,
      }}
    >
      <div
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-md px-2 py-1.5 text-[0.8125rem] leading-tight sm:px-2.5",
          booking ? "bg-brand-violet text-white" : "border-2 border-dashed border-brand-violet/45 bg-white text-brand-dark"
        )}
      >
        <span className="sr-only">{start}:00, </span>
        <span className="truncate font-semibold">{booking ? booking.service : "Libre"}</span>
        {booking && <span className="mt-0.5 truncate">{booking.zone}</span>}
      </div>
    </li>
  )
}

// 6.6 de 7 horas: el corte a mitad de bloque muestra que la jornada sigue.
function Week({ example, className }: { example: WeekExample; className: string }) {
  return (
    <div className={cn(COLUMNS, className)}>
      <div aria-hidden="true" className="h-[calc(var(--hour)*6.6+2.75rem)] overflow-hidden pt-11 text-right text-xs tabular-nums text-brand-gray">
        {HOURS.map((h) => (
          <div key={h} className="h-(--hour) pr-2 pt-1 sm:pr-3">
            {h}:00
          </div>
        ))}
      </div>
      {example.days.map((day, i) => (
        <div key={day.name} className={cn("min-w-0 border-l border-gray-200", DAY_VISIBILITY[i])}>
          <p className="flex h-11 items-center px-2.5 text-sm font-semibold text-brand-dark">{day.name}</p>
          <ul className="relative h-[calc(var(--hour)*6.6)] overflow-hidden bg-[linear-gradient(to_bottom,var(--color-gray-200)_1px,transparent_1px)] bg-size-[100%_var(--hour)]">
            {day.slots.map((slot) => (
              <Slot key={slot.start} slot={slot} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

/** Agenda semanal de ejemplo. El cambio de rubro usa radios nativos: no necesita JS de cliente. */
export function ProWeekAgenda() {
  const [trade, wellness] = WEEK_EXAMPLES
  return (
    <figure className="group/agenda overflow-hidden rounded-t-2xl border border-b-0 border-gray-300 bg-white [--hour:3.25rem]">
      <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <figcaption className="text-sm text-brand-gray">
          <span className="font-semibold text-brand-dark">Agenda de ejemplo.</span> Elegí un rubro para ver su semana.
        </figcaption>
        <fieldset className="flex rounded-lg bg-brand-bg p-1">
          <legend className="sr-only">Rubro de la agenda de ejemplo</legend>
          {WEEK_EXAMPLES.map((ex, i) => (
            <label
              key={ex.id}
              className="relative flex min-h-10 flex-1 cursor-pointer items-center justify-center rounded-md px-4 text-sm font-semibold text-brand-dark transition-colors has-checked:bg-brand-dark has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-violet motion-reduce:transition-none"
            >
              <input
                type="radio"
                name="agenda-ejemplo"
                id={`agenda-${ex.id}`}
                defaultChecked={i === 0}
                className="absolute inset-0 cursor-pointer appearance-none opacity-0"
              />
              {ex.label}
            </label>
          ))}
        </fieldset>
      </div>

      {/* Fila "todo el día": lo que vale siempre, sin fin a la vista, sale por el borde derecho */}
      <div className="grid grid-cols-[2.75rem_minmax(0,1fr)] border-y border-gray-200 py-2 sm:grid-cols-[3.5rem_minmax(0,1fr)] lg:grid-cols-[4rem_minmax(0,1fr)]">
        <ul className="col-start-2 space-y-1 pl-1 text-sm font-semibold sm:pl-1.5">
          <li className="rounded-l-md bg-brand-dark px-2.5 py-1.5 text-white">Tu perfil, gratis para siempre</li>
          <li className="rounded-l-md bg-brand-violet/15 px-2.5 py-1.5 text-brand-dark">Primer mes Premium, sin costo</li>
        </ul>
      </div>

      <Week example={trade} className="group-has-[#agenda-bienestar:checked]/agenda:hidden" />
      <Week example={wellness} className="hidden group-has-[#agenda-bienestar:checked]/agenda:grid" />
    </figure>
  )
}
