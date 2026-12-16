"use client"

import { useState } from "react"
import { toast } from "sonner"
import { MoreVertical, Pencil, Trash2 } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { PortfolioFormValue } from "@/components/profesionales/PortfolioForm"
import { PortfolioPost } from "@/components/profesionales/PortfolioPost"
import type { PostAuthor } from "@/components/profesionales/PortfolioPiece"

export function PortfolioCard({
  item,
  author,
  onEdit,
  onOpen,
  onChanged,
}: {
  item: PortfolioFormValue
  author: PostAuthor
  onEdit: () => void
  onOpen: () => void
  onChanged: () => void
}) {
  const [busy, setBusy] = useState(false)

  async function handleDelete() {
    if (!confirm("¿Eliminar esta publicación? Esta acción no se puede deshacer.")) return
    setBusy(true)
    try {
      const res = await fetch(`/api/profesional/portfolio/${item.id}`, { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        toast.error(data?.error ?? "No se pudo eliminar")
        return
      }
      toast.success("Publicación eliminada")
      onChanged()
    } catch {
      toast.error("No se pudo eliminar")
    } finally {
      setBusy(false)
    }
  }

  const label = item.title || "Trabajo realizado"

  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          disabled={busy}
          className="-mr-2 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-brand-dark hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green disabled:opacity-60"
          aria-label={`Opciones de ${label}`}
        >
          <MoreVertical size={18} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-white border-gray-200">
        <DropdownMenuItem onClick={onEdit} className="cursor-pointer gap-2 text-brand-dark">
          <Pencil size={14} /> Editar
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleDelete} className="cursor-pointer gap-2 text-red-600 focus:text-red-600">
          <Trash2 size={14} /> Eliminar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <PortfolioPost
      data={{ ...item, keys: item.images.map((i) => i.imageUrl).filter(Boolean) }}
      author={author}
      onOpen={onOpen}
      menu={menu}
    />
  )
}
