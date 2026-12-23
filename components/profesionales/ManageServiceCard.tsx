"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import Link from "next/link"
import { Briefcase, Pencil, Trash2, Play, Pause } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { formatDuration } from "@/lib/time"
import { formatPrice } from "@/lib/format-price"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export type ServiceStatus = "ACTIVE" | "DRAFT" | "PAUSED"

export type ManagedService = {
  id: string
  title: string
  description: string | null
  price: unknown
  durationMin: number | null
  modality: "ONLINE" | "IN_PERSON" | "HYBRID" | null
  categoryId: string | null
  imageUrl: string | null
  status: ServiceStatus
}

const MODALIDAD_LABEL: Record<string, string> = {
  ONLINE: "Online",
  IN_PERSON: "Presencial",
  HYBRID: "Híbrido",
}

const STATUS_BADGE: Record<ServiceStatus, string> = {
  ACTIVE: "bg-brand-green text-white",
  DRAFT: "bg-gray-400 text-white",
  PAUSED: "bg-amber-500 text-white",
}

const STATUS_LABEL: Record<ServiceStatus, string> = {
  ACTIVE: "Activo",
  DRAFT: "Borrador",
  PAUSED: "Pausado",
}

export function ManageServiceCard({
  service,
  onChanged,
}: {
  service: ManagedService
  onChanged: () => unknown
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  async function setStatus(status: ServiceStatus) {
    setBusy(true)
    try {
      const res = await fetch(`/api/profesional/servicios/${service.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        toast.error(data?.error ?? "No se pudo actualizar")
        return
      }
      toast.success(status === "ACTIVE" ? "Servicio activo: ya se ve en tu perfil" : "Servicio pausado: ya no se ve en tu perfil")
      onChanged()
      router.refresh()
    } catch (e) {
      console.error("ManageServiceCard estado", e)
      toast.error("No se pudo actualizar")
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    setBusy(true)
    try {
      const res = await fetch(`/api/profesional/servicios/${service.id}`, { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        toast.error(data?.error ?? "No se pudo eliminar")
        return
      }
      toast.success("Servicio eliminado")
      setConfirmOpen(false)
      onChanged()
      router.refresh()
    } catch (e) {
      console.error("ManageServiceCard eliminar", e)
      toast.error("No se pudo eliminar")
    } finally {
      setBusy(false)
    }
  }

  const isActive = service.status === "ACTIVE"
  // Un borrador sin precio no se puede publicar: primero hay que completarlo.
  const canPublish = Number(service.price) > 0

  return (
    <div data-testid="manage-service" className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
      <div className="flex min-w-0 items-center gap-3">
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-bg">
          {service.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/avatar?key=${encodeURIComponent(service.imageUrl)}`}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <Briefcase size={20} className="text-brand-gray" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0">
          <h3 className="line-clamp-2 break-words font-semibold leading-snug text-brand-dark">{service.title}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-brand-gray">
            <Badge className={STATUS_BADGE[service.status]}>{STATUS_LABEL[service.status]}</Badge>
            <span className="font-semibold text-brand-dark">{formatPrice(service.price) || "Sin precio"}</span>
            {service.durationMin ? <span>{formatDuration(service.durationMin)}</span> : null}
            {service.modality ? <span>{MODALIDAD_LABEL[service.modality]}</span> : null}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button asChild variant="outline" className="min-h-11 flex-1 lg:w-32 lg:flex-none">
          <Link href={`/profesional/servicios/${service.id}/editar`} aria-label={`Editar ${service.title}`}>
            <Pencil /> {canPublish ? "Editar" : "Completar"}
          </Link>
        </Button>
        {isActive || canPublish ? (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => setStatus(isActive ? "PAUSED" : "ACTIVE")}
            aria-label={`${isActive ? "Pausar" : "Activar"} ${service.title}`}
            className="min-h-11 flex-1 lg:w-28 lg:flex-none"
          >
            {isActive ? <Pause /> : <Play />} {isActive ? "Pausar" : "Activar"}
          </Button>
        ) : (
          <span aria-hidden="true" className="hidden w-28 lg:block" />
        )}
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => setConfirmOpen(true)}
          aria-label={`Eliminar ${service.title}`}
          className="h-11 w-11 shrink-0 px-0 text-red-600 hover:bg-red-50"
        >
          <Trash2 />
        </Button>
      </div>

      <Dialog open={confirmOpen} onOpenChange={(open) => { if (!busy) setConfirmOpen(open) }}>
        <DialogContent>
          <DialogHeader className="pr-10 text-left">
            <DialogTitle className="leading-snug">¿Eliminar “{service.title}”?</DialogTitle>
            <DialogDescription>
              No se puede deshacer.{isActive ? " Si solo querés ocultarlo por un tiempo, pausalo." : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setConfirmOpen(false)} className="min-h-12 sm:min-h-11">
              Cancelar
            </Button>
            <Button type="button" variant="destructive" disabled={busy} onClick={handleDelete} className="min-h-12 sm:min-h-11">
              {busy ? "Eliminando..." : "Eliminar servicio"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
