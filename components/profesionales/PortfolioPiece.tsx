import { BadgeCheck, ImageOff, Play } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

// Piezas comunes de una publicación con formato de post (trabajo ya realizado).
// Se usan en el panel del profesional, en el perfil público y en el detalle.

export type PostAuthor = {
  name: string
  username: string
  avatarSrc: string | null
}

function range(min: number | null | undefined, max: number | null | undefined, fmt: (n: number) => string) {
  const lo = min && min > 0 ? min : null
  const hi = max && max > 0 ? max : null
  if (lo == null && hi == null) return null
  if (lo == null) return fmt(hi!)
  if (hi == null || hi === lo) return fmt(lo)
  return `${fmt(lo)}-${fmt(hi)}`
}

export function authorHandle(author: PostAuthor) {
  return author.username ? `@${author.username}` : author.name
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("")
}

/** Cabecera de post: avatar, @usuario y la etiqueta "Trabajo realizado". `menu` va a la derecha. */
export function PostHeader({ author, menu }: { author: PostAuthor; menu?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5">
      <Avatar className="h-9 w-9">
        {author.avatarSrc && <AvatarImage src={author.avatarSrc} alt="" />}
        <AvatarFallback className="bg-brand-dark text-xs font-medium text-white">{initials(author.name) || "?"}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold leading-tight text-brand-dark">{authorHandle(author)}</p>
        <p className="mt-0.5 inline-flex items-center gap-1 text-xs leading-tight text-brand-gray">
          <BadgeCheck size={12} aria-hidden="true" /> Trabajo realizado
        </p>
      </div>
      {menu}
    </div>
  )
}

export function PieceVideoMark() {
  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <span className="rounded-full bg-brand-dark/70 p-3 text-white">
        <Play size={20} className="fill-white" />
      </span>
    </span>
  )
}

export function PieceNoMedia() {
  return (
    <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gray-200 text-brand-gray">
      <ImageOff size={28} aria-hidden="true" />
      <span className="text-xs">Sin imagen</span>
    </span>
  )
}

export function formatStartedAt(value: string | Date | null | undefined) {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString("es-AR", { month: "long", year: "numeric", timeZone: "UTC" })
}

/** "Costó $X · Llevó X horas · fecha": datos secundarios con rótulo, nunca un precio de venta. */
export function PieceFacts({
  costMin,
  costMax,
  durationMin,
  durationMax,
  startedAt,
  className = "",
}: {
  costMin: number | null | undefined
  costMax: number | null | undefined
  durationMin: number | null | undefined
  durationMax: number | null | undefined
  startedAt?: string | Date | null
  className?: string
}) {
  const cost = range(costMin, costMax, (n) => `$${n.toLocaleString("es-AR")}`)
  const duration = range(durationMin, durationMax, String)
  const date = formatStartedAt(startedAt)
  const parts = [
    cost && `Costó ${cost}`,
    duration && `Llevó ${duration} ${duration === "1" ? "hora" : "horas"}`,
    date,
  ].filter(Boolean)
  if (parts.length === 0) return null
  return <p className={`text-xs text-brand-gray ${className}`}>{parts.join(" · ")}</p>
}

export function PieceTags({ tags, className = "" }: { tags?: string[] | null; className?: string }) {
  const list = (tags ?? []).filter(Boolean)
  if (list.length === 0) return null
  return (
    <p className={`flex flex-wrap gap-x-2 text-sm text-brand-violet ${className}`}>
      {list.map((t, i) => (
        <span key={`${t}-${i}`}>#{t.replace(/^#/, "").replace(/\s+/g, "")}</span>
      ))}
    </p>
  )
}
