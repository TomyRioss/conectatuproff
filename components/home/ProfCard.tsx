import Link from "next/link"
import { Star, MapPin, BadgeCheck, ArrowUpRight } from "lucide-react"
import { ProBadge } from "@/components/ui/ProBadge"
import { formatLocation } from "@/lib/format-location"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export type ProfCardData = {
  slug: string
  name: string
  specialty: string
  zone: string
  rating: number
  reviews: number
  priceFrom: number | null
  premium: boolean
  verified: boolean
  initials: string
  color: string
  avatarSrc?: string | null
}

export function ProfCard({ pro, variant = "default", reserveAction = false }: { pro: ProfCardData; variant?: "default" | "dark"; reserveAction?: boolean }) {
  const isDark = variant === "dark"
  const hasReviews = pro.reviews > 0
  const muted = isDark ? "text-white/70" : "text-brand-gray"

  return (
    <Link
      href={`/perfil/profesional/${pro.slug}`}
      className={`group flex h-full flex-col rounded-2xl border p-5 shadow-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
        isDark
          ? "border-white/20 bg-white/10 hover:bg-white/20 focus-visible:ring-white focus-visible:ring-offset-brand-violet"
          : "border-gray-200 bg-white hover:-translate-y-0.5 hover:border-brand-violet hover:shadow-md focus-visible:ring-brand-violet"
      }`}
    >
      <div className="flex items-center gap-4">
        <Avatar
          className={`h-14 w-14 shrink-0 rounded-xl ${pro.premium ? "ring-2 ring-brand-violet ring-offset-2" : ""} ${isDark ? "ring-offset-transparent" : ""}`}
        >
          {pro.avatarSrc && <AvatarImage src={pro.avatarSrc} alt={pro.name} className="object-cover" />}
          <AvatarFallback className="rounded-xl bg-brand-dark text-lg font-semibold text-white">
            {pro.initials}
          </AvatarFallback>
        </Avatar>

        <div className={`min-w-0 flex-1 ${reserveAction ? "pr-9" : ""}`}>
          <div className="flex min-w-0 items-center gap-1.5">
            <h3 className={`min-w-0 truncate text-base font-semibold leading-tight ${isDark ? "text-white" : "text-brand-dark"}`}>
              {pro.name}
            </h3>
            {pro.verified && (
              <BadgeCheck
                size={18}
                className="shrink-0 fill-brand-green text-white"
                role="img"
                aria-label="Verificado"
              />
            )}
          </div>
          <p className={`mt-0.5 truncate text-sm ${muted}`}>{pro.specialty}</p>
          {pro.premium && <ProBadge className="mt-1.5" />}
        </div>
      </div>

      <div className={`mb-4 mt-4 flex items-center gap-1.5 text-sm ${muted}`}>
        <MapPin size={14} className="shrink-0" aria-hidden="true" />
        <span className="truncate" data-testid="prof-card-zone" title={pro.zone}>{formatLocation(pro.zone)}</span>
      </div>

      <div className={`mt-auto flex items-center justify-between gap-3 border-t pt-4 ${isDark ? "border-white/20" : "border-gray-200"}`}>
        <div className="flex min-h-7 items-center text-sm">
          {hasReviews ? (
            <div className={`flex items-center gap-1 font-semibold ${isDark ? "text-white" : "text-brand-dark"}`}>
              <Star size={14} className={isDark ? "fill-white" : "fill-brand-violet text-brand-violet"} aria-hidden="true" />
              <span>{pro.rating}</span>
              <span className={`font-normal ${muted}`}>({pro.reviews})</span>
            </div>
          ) : (
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${isDark ? "bg-white/15 text-white" : "bg-brand-bg text-brand-gray"}`}>
              Nuevo
            </span>
          )}
        </div>

        <div className="flex min-h-7 items-center gap-1.5">
          {pro.priceFrom != null ? (
            <p className={`text-right font-semibold ${isDark ? "text-brand-green" : "text-brand-violet"}`}>
              <span className={`mr-1 text-xs font-normal ${muted}`}>Desde</span>
              <span className="text-lg">${pro.priceFrom.toLocaleString("es-AR")}</span>
            </p>
          ) : (
            <p className={`text-sm font-medium ${muted}`}>Consultar precio</p>
          )}
          <ArrowUpRight
            size={16}
            className={`shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${muted}`}
            aria-hidden="true"
          />
        </div>
      </div>
    </Link>
  )
}
