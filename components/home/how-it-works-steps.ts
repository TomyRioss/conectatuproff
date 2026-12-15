import { Search, CalendarCheck, CheckCircle2, type LucideIcon } from "lucide-react"

export type HowItWorksStepData = {
  number: string
  icon: LucideIcon
  title: string
  description: string
  /** Color del marcador numerado sobre el riel. */
  marker: string
  /** Segmento vertical (mobile) hacia el paso siguiente. */
  segment: string
  /** Superficie de la card. El último paso es el resultado: card oscura. */
  card: string
  iconTile: string
  titleColor: string
  descriptionColor: string
}

export const HOW_IT_WORKS_STEPS: HowItWorksStepData[] = [
  {
    number: "1",
    icon: Search,
    title: "Elegí al profesional",
    description:
      "Buscá por servicio, barrio y disponibilidad. Leé reseñas de otros clientes y elegí el que mejor se adapte a vos.",
    marker: "bg-brand-green",
    segment: "from-brand-green to-brand-violet",
    card: "bg-brand-bg border-gray-200",
    iconTile: "bg-brand-green/15 text-brand-dark",
    titleColor: "text-brand-dark",
    descriptionColor: "text-brand-gray",
  },
  {
    number: "2",
    icon: CalendarCheck,
    title: "Coordiná el servicio",
    description:
      "Solicitá un turno o hacé una consulta directamente desde el perfil. Recibís confirmación por email al instante.",
    marker: "bg-brand-violet",
    segment: "from-brand-violet to-brand-dark",
    card: "bg-brand-bg border-gray-200",
    iconTile: "bg-brand-violet/15 text-brand-dark",
    titleColor: "text-brand-dark",
    descriptionColor: "text-brand-gray",
  },
  {
    number: "3",
    icon: CheckCircle2,
    title: "Servicio completado",
    description:
      "El profesional se presenta, hace su trabajo y vos dejás una reseña para ayudar a la comunidad.",
    marker: "bg-brand-dark",
    segment: "",
    card: "bg-brand-dark border-brand-dark",
    iconTile: "bg-white/10 text-brand-green",
    titleColor: "text-white",
    descriptionColor: "text-white/75",
  },
]
