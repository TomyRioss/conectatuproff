/** Semanas ilustrativas de la sección para profesionales. No son datos reales. */
export const AGENDA_FIRST_HOUR = 9
export const AGENDA_LAST_HOUR = 16

export interface WeekSlot {
  /** Hora de inicio, en punto. */
  start: number
  hours: number
  /** Sin reserva: el hueco figura libre. */
  booking?: { service: string; zone: string }
}

export interface WeekExample {
  id: string
  label: string
  days: { name: string; slots: WeekSlot[] }[]
}

const booked = (start: number, hours: number, service: string, zone: string): WeekSlot => ({
  start,
  hours,
  booking: { service, zone },
})
const free = (start: number, hours: number): WeekSlot => ({ start, hours })

export const WEEK_EXAMPLES: [WeekExample, WeekExample] = [
  {
    id: "oficio",
    label: "Electricista",
    days: [
      { name: "Lunes", slots: [booked(9, 2, "Cambio de tablero", "Caballito"), free(13, 1), booked(14, 2, "Instalar luces", "Flores")] },
      { name: "Martes", slots: [free(10, 1), booked(11, 2, "Revisar térmica", "Lanús"), free(15, 1)] },
      { name: "Miércoles", slots: [booked(9, 1, "Presupuesto", "Palermo"), booked(12, 3, "Cableado de cocina", "Avellaneda")] },
      { name: "Jueves", slots: [free(9, 1), booked(10, 2, "Instalar aire", "San Isidro"), free(14, 2)] },
      { name: "Viernes", slots: [booked(9, 2, "Puesta a tierra", "Quilmes"), free(12, 1), booked(13, 2, "Sumar enchufes", "Almagro")] },
      { name: "Sábado", slots: [booked(10, 1, "Urgencia", "Villa Crespo"), free(11, 2)] },
    ],
  },
  {
    id: "bienestar",
    label: "Masajista",
    days: [
      { name: "Lunes", slots: [free(10, 1), booked(11, 1, "Masaje relajante", "Belgrano"), booked(14, 2, "Piedras calientes", "Núñez")] },
      { name: "Martes", slots: [booked(9, 1, "Drenaje linfático", "Olivos"), free(12, 2), booked(14, 2, "Masaje deportivo", "Saavedra")] },
      { name: "Miércoles", slots: [booked(10, 2, "Descontracturante", "Palermo"), free(13, 1), free(15, 1)] },
      { name: "Jueves", slots: [booked(9, 1, "Reflexología", "Colegiales"), free(11, 1), booked(13, 2, "Descontracturante", "Vicente López")] },
      { name: "Viernes", slots: [free(9, 2), booked(12, 1, "Masaje relajante", "Recoleta"), booked(14, 1, "Masaje deportivo", "Martínez")] },
      { name: "Sábado", slots: [booked(9, 2, "Masaje en pareja", "San Telmo"), free(12, 1)] },
    ],
  },
]
