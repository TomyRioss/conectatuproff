"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ManageServiceCard, type ManagedService, type ServiceStatus } from "@/components/profesionales/ManageServiceCard"

const TABS: { key: ServiceStatus; label: string }[] = [
  { key: "ACTIVE", label: "Activo" },
  { key: "DRAFT", label: "Borrador" },
  { key: "PAUSED", label: "Pausado" },
]

export function ServicesList({ initialServices }: { initialServices: ManagedService[] }) {
  const [services, setServices] = useState(initialServices)
  const [tab, setTab] = useState<ServiceStatus>("ACTIVE")

  async function refetch() {
    try {
      const res = await fetch("/api/profesional/servicios")
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setServices(await res.json())
    } catch (e) {
      console.error("ServicesList", e)
      toast.error("No se pudo actualizar la lista. Recargá la página.")
    }
  }

  const filtered = services.filter((s) => s.status === tab)

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="mb-4 sm:mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-brand-dark font-display">Servicios</h1>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-gray-200 mb-6">
        <div className="flex items-center gap-1 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
        {TABS.map((t) => {
          const count = services.filter((s) => s.status === t.key).length
          const active = tab === t.key
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2.5 min-h-[44px] text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
                active
                  ? "border-brand-green text-brand-dark"
                  : "border-transparent text-brand-gray hover:text-brand-dark"
              }`}
            >
              {t.label.toUpperCase()}
              {count > 0 && (
                <span
                  className={`text-xs rounded-full h-5 min-w-5 px-1.5 flex items-center justify-center ${
                    active ? "bg-brand-green text-white" : "bg-gray-200 text-brand-gray"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}
        </div>
        <Button asChild className="bg-brand-green text-white hover:opacity-90 gap-2 mb-3 sm:mb-2 w-full sm:w-auto min-h-[48px] sm:min-h-0 justify-center">
          <Link href="/profesional/servicios/nuevo">
            <Plus size={16} /> Nuevo servicio
          </Link>
        </Button>
      </div>

      {services.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white px-4 py-10 text-center text-sm text-brand-dark">
          Todavía no tenés servicios. Creá el primero con “Nuevo servicio”.
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-brand-gray text-sm">No hay servicios en este estado.</p>
      ) : (
        <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white px-4">
          {filtered.map((s) => (
            <li key={s.id}>
              <ManageServiceCard service={s} onChanged={refetch} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
