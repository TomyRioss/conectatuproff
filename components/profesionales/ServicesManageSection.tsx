"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { toast } from "sonner"
import { Loader2, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { FirstServiceDialog } from "@/components/profesionales/FirstServiceDialog"
import { ManageServiceCard, type ManagedService } from "@/components/profesionales/ManageServiceCard"

/** "Mis servicios" en el panel del profesional. Con `welcome` abre el alta del primer servicio si todavía no tiene. */
export function ServicesManageSection({
  username,
  firstName,
  welcome = false,
}: {
  username: string
  firstName: string
  welcome?: boolean
}) {
  const pathname = usePathname()
  const [services, setServices] = useState<ManagedService[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/profesional/servicios")
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      const list: ManagedService[] = Array.isArray(data) ? data : []
      setServices(list)
      setFailed(false)
      return list
    } catch (e) {
      console.error("ServicesManageSection", e)
      setFailed(true)
      toast.error("No se pudieron cargar tus servicios")
      return null
    }
  }, [])

  useEffect(() => {
    // La carga corre fuera del cuerpo síncrono del efecto
    const id = setTimeout(async () => {
      const list = await load()
      if (welcome && list?.length === 0) setDialogOpen(true)
    }, 0)
    return () => clearTimeout(id)
  }, [load, welcome])

  function handleDialogChange(open: boolean) {
    setDialogOpen(open)
    // Quita ?bienvenida=1 para que el popup no vuelva a abrirse al recargar.
    if (!open && welcome) window.history.replaceState(null, "", pathname)
  }

  return (
    <section
      id="mis-servicios"
      aria-labelledby="services-heading"
      className="rounded-2xl border-2 border-brand-violet/30 bg-white p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="services-heading" className="font-display text-lg font-bold text-brand-dark">Mis servicios</h2>
          <p className="mt-1 text-sm text-brand-gray">Es lo que tus clientes reservan. Los activos se ven en tu perfil.</p>
        </div>
        {services && services.length > 0 && (
          <Button asChild className="min-h-11">
            <Link href="/profesional/servicios/nuevo"><Plus /> Nuevo servicio</Link>
          </Button>
        )}
      </div>

      {services === null ? (
        failed ? (
          <div className="flex flex-col items-center gap-3 rounded-xl bg-brand-bg px-4 py-6 text-center">
            <p className="text-sm text-brand-dark">No pudimos cargar tus servicios.</p>
            <Button type="button" variant="outline" onClick={() => void load()} className="min-h-11">Reintentar</Button>
          </div>
        ) : (
          <div className="flex min-h-24 items-center justify-center text-brand-gray" role="status" aria-label="Cargando servicios">
            <Loader2 size={20} className="animate-spin" />
          </div>
        )
      ) : services.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl bg-brand-bg px-4 py-8 text-center">
          <p className="max-w-sm text-sm text-brand-dark">
            Todavía no tenés servicios. Creá el primero para que tus clientes puedan reservarlo.
          </p>
          <Button type="button" onClick={() => setDialogOpen(true)} className="min-h-11">
            <Plus /> Crear mi primer servicio
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-gray-200">
          {services.map((service) => (
            <li key={service.id}>
              <ManageServiceCard service={service} onChanged={load} />
            </li>
          ))}
        </ul>
      )}

      <FirstServiceDialog
        open={dialogOpen}
        onOpenChange={handleDialogChange}
        onCreated={() => void load()}
        username={username}
        firstName={firstName}
      />
    </section>
  )
}
