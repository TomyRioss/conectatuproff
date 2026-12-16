"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight, Images } from "lucide-react"
import { PortfolioMedia, isVideoKey } from "@/components/profesionales/PortfolioMedia"
import {
  PieceFacts,
  PieceNoMedia,
  PieceTags,
  PieceVideoMark,
  PostHeader,
  authorHandle,
  type PostAuthor,
} from "@/components/profesionales/PortfolioPiece"

export type PostData = {
  title: string | null
  description: string | null
  costMin: number | null
  costMax: number | null
  durationMin: number | null
  durationMax: number | null
  tags?: string[] | null
  startedAt?: string | Date | null
  /** claves de imagen/video en orden; vacío = sin imagen */
  keys: string[]
}

const arrow =
  "absolute top-1/2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white/90 text-brand-dark shadow hover:bg-white focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:outline-none"

/**
 * Publicación con formato de post: cabecera (autor), imagen cuadrada limpia,
 * pie (autor + título, descripción con "ver más") y línea de datos.
 * Sin me gusta, comentarios ni compartir: la app no tiene esas funciones.
 */
export function PortfolioPost({
  data,
  author,
  onOpen,
  menu,
  className = "",
}: {
  data: PostData
  author: PostAuthor
  onOpen: () => void
  menu?: React.ReactNode
  className?: string
}) {
  const [index, setIndex] = useState(0)
  const { keys } = data
  const multi = keys.length > 1
  const current = keys[index]
  const label = data.title || "Trabajo realizado"
  const long = !!data.description && (data.description.length > 90 || data.description.includes("\n"))

  const go = (delta: number) => () => setIndex((i) => (i + delta + keys.length) % keys.length)

  return (
    <article className={`flex min-w-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white ${className}`}>
      <PostHeader author={author} menu={menu} />

      <div className="relative aspect-square bg-gray-200">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Ver detalles: ${data.title || "Publicación"}`}
          className="absolute inset-0 block h-full w-full cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-brand-green"
        >
          {current ? (
            <PortfolioMedia mediaKey={current} alt={label} className="absolute inset-0" hideBadge />
          ) : (
            <PieceNoMedia />
          )}
          {current && isVideoKey(current) && <PieceVideoMark />}
        </button>
        {multi && (
          <>
            <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-brand-dark/70 px-2.5 py-1 text-xs font-medium text-white">
              <Images size={14} aria-hidden="true" /> {index + 1}/{keys.length}
            </span>
            <button type="button" aria-label="Imagen anterior" onClick={go(-1)} className={`${arrow} left-2`}>
              <ChevronLeft size={18} />
            </button>
            <button type="button" aria-label="Imagen siguiente" onClick={go(1)} className={`${arrow} right-2`}>
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 px-3 pb-3 pt-2.5">
        {multi && (
          <div className="flex justify-center gap-1.5 pb-1" aria-hidden="true">
            {keys.map((k, i) => (
              <span key={`${k}-${i}`} className={`h-1.5 w-1.5 rounded-full ${i === index ? "bg-brand-dark" : "bg-gray-300"}`} />
            ))}
          </div>
        )}
        {(data.title || data.description) && (
          <p className="text-sm leading-snug text-brand-dark">
            <span className="font-semibold">{authorHandle(author)}</span>
            {data.title && <> {data.title}</>}
          </p>
        )}
        {data.description && (
          <p className="line-clamp-2 text-sm leading-snug text-brand-gray">{data.description}</p>
        )}
        {long && (
          <button
            type="button"
            onClick={onOpen}
            aria-label={`Ver más de ${label}`}
            className="-ml-1 w-fit cursor-pointer rounded px-1 py-1.5 text-left text-xs text-brand-gray underline-offset-2 hover:text-brand-dark hover:underline focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:outline-none"
          >
            ver más
          </button>
        )}
        <PieceTags tags={data.tags} />
        <PieceFacts
          costMin={data.costMin}
          costMax={data.costMax}
          durationMin={data.durationMin}
          durationMax={data.durationMax}
          startedAt={data.startedAt}
          className="mt-auto pt-1"
        />
      </div>
    </article>
  )
}
