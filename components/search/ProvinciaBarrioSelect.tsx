"use client"

import { useEffect, useState } from "react"
import { Check, ChevronDown, Loader2, Map, MapPin } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"

const GEOREF = "https://apis.datos.gob.ar/georef/api"
const CABA_PROV_ID = "02"

const BARRIOS_CABA = [
  "Agronomía", "Almagro", "Balvanera", "Barracas", "Belgrano", "Boca", "Boedo",
  "Caballito", "Chacarita", "Coghlan", "Colegiales", "Constitución", "Flores",
  "Floresta", "Liniers", "Mataderos", "Monserrat", "Monte Castro", "Nueva Pompeya",
  "Nuñez", "Palermo", "Parque Avellaneda", "Parque Chacabuco", "Parque Chas",
  "Parque Patricios", "Paternal", "Puerto Madero", "Recoleta", "Retiro",
  "Saavedra", "San Cristóbal", "San Nicolás", "San Telmo", "Vélez Sarsfield",
  "Versalles", "Villa Crespo", "Villa del Parque", "Villa Devoto",
  "Villa General Mitre", "Villa Lugano", "Villa Luro", "Villa Ortúzar",
  "Villa Pueyrredón", "Villa Real", "Villa Riachuelo", "Villa Santa Rita",
  "Villa Soldati", "Villa Urquiza",
]

type Option = { value: string; label: string }

type ComboboxProps = {
  id: string
  label: string
  placeholder: string
  searchPlaceholder: string
  emptyText: string
  icon: React.ReactNode
  options: Option[]
  value: string
  onChange: (v: string) => void
  disabled?: boolean
  loading?: boolean
  clearLabel?: string
  className?: string
  align?: "start" | "end"
}

function Combobox({
  id, label, placeholder, searchPlaceholder, emptyText, icon, options, value, onChange,
  disabled = false, loading = false, clearLabel, className, align = "start",
}: ComboboxProps) {
  const [open, setOpen] = useState(false)
  const selected = options.find((o) => o.value === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          aria-label={label}
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "flex w-full items-center gap-2 rounded-xl bg-brand-bg px-3 py-2 text-left text-base outline-none",
            "focus-visible:ring-2 focus-visible:ring-brand-violet/40 disabled:cursor-not-allowed disabled:opacity-60",
            className
          )}
        >
          <span className="shrink-0 text-brand-dark" aria-hidden="true">{icon}</span>
          <span className={cn("flex-1 truncate", selected ? "font-medium text-brand-dark" : "text-gray-600")}>
            {selected?.label ?? placeholder}
          </span>
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={cn("shrink-0 text-brand-dark transition-transform duration-200", open && "rotate-180")}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align={align} collisionPadding={16} className="w-[var(--radix-popover-trigger-width)] min-w-[260px] max-w-[calc(100vw-2rem)] p-0">
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            {loading ? (
              <div className="flex items-center gap-2 px-3 py-6 text-sm text-gray-600">
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                Cargando...
              </div>
            ) : (
              <>
                <CommandEmpty>{emptyText}</CommandEmpty>
                <CommandGroup>
                  {clearLabel && value && (
                    <CommandItem
                      value="__clear__"
                      onSelect={() => { onChange(""); setOpen(false) }}
                      className="text-gray-600"
                      keywords={[""]}
                    >
                      {clearLabel}
                    </CommandItem>
                  )}
                  {options.map((o) => (
                    <CommandItem
                      key={o.value}
                      value={o.label}
                      onSelect={() => { onChange(o.value); setOpen(false) }}
                      className={cn(o.value === value && "bg-brand-violet/10 font-medium")}
                    >
                      <span className="flex-1 truncate">{o.label}</span>
                      {o.value === value && <Check size={16} aria-hidden="true" className="shrink-0 text-brand-dark" />}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

type Props = {
  barrio: string
  onBarrioChange: (v: string) => void
  className?: string
}

export default function ProvinciaBarrioSelect({ barrio, onBarrioChange, className }: Props) {
  const [pickedProvId, setPickedProvId] = useState("")
  const [provincias, setProvincias] = useState<Option[]>([])
  const [provLoading, setProvLoading] = useState(true)
  const [fetched, setFetched] = useState<{ provId: string; zonas: string[] }>({ provId: "", zonas: [] })

  // Una zona recibida desde afuera (ej. búsqueda con IA) sin provincia elegida: asumir CABA.
  const provId = pickedProvId || (barrio ? CABA_PROV_ID : "")
  const isCaba = provId === CABA_PROV_ID
  const zonas = isCaba ? BARRIOS_CABA : fetched.provId === provId ? fetched.zonas : []
  const zonasLoading = !!provId && !isCaba && fetched.provId !== provId

  useEffect(() => {
    const ctrl = new AbortController()
    fetch(`${GEOREF}/provincias?campos=id,nombre&max=30&orden=nombre`, { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`georef provincias ${r.status}`)
        return r.json()
      })
      .then((d) => setProvincias((d.provincias ?? []).map((p: { id: string; nombre: string }) => ({ value: p.id, label: p.nombre }))))
      .catch((err) => {
        if (ctrl.signal.aborted) return
        console.error("[ProvinciaBarrioSelect] provincias", err)
        toast.error("No se pudieron cargar las provincias. Intentá de nuevo.")
      })
      .finally(() => { if (!ctrl.signal.aborted) setProvLoading(false) })
    return () => ctrl.abort()
  }, [])

  useEffect(() => {
    if (!provId || provId === CABA_PROV_ID) return
    const ctrl = new AbortController()
    fetch(`${GEOREF}/municipios?provincia=${provId}&campos=nombre&max=600&orden=nombre`, { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`georef municipios ${r.status}`)
        return r.json()
      })
      .then((d) => setFetched({ provId, zonas: (d.municipios ?? []).map((m: { nombre: string }) => m.nombre) }))
      .catch((err) => {
        if (ctrl.signal.aborted) return
        console.error("[ProvinciaBarrioSelect] municipios", err)
        setFetched({ provId, zonas: [] })
        toast.error("No se pudieron cargar los barrios. Intentá de nuevo.")
      })
    return () => ctrl.abort()
  }, [provId])

  const barrioOptions: Option[] = zonas.map((z) => ({ value: z, label: z }))
  if (barrio && !zonas.includes(barrio)) barrioOptions.unshift({ value: barrio, label: barrio })

  function handleProvincia(id: string) {
    setPickedProvId(id)
    if (barrio) onBarrioChange("")
  }

  return (
    <div className={cn("grid min-w-0 grid-cols-2 gap-2", className)}>
      <Combobox
        id="hero-provincia"
        label="Provincia"
        placeholder="Provincia"
        searchPlaceholder="Buscar provincia..."
        emptyText="Sin resultados"
        icon={<Map size={18} />}
        options={provincias}
        value={provId}
        onChange={handleProvincia}
        loading={provLoading}
        className="min-w-0"
      />
      <Combobox
        id="hero-barrio"
        label="Barrio"
        placeholder="Barrio"
        searchPlaceholder="Buscar barrio..."
        emptyText="Sin resultados"
        icon={<MapPin size={18} />}
        options={barrioOptions}
        value={barrio}
        onChange={onBarrioChange}
        disabled={!provId}
        loading={zonasLoading}
        clearLabel="Todos los barrios"
        className="min-w-0"
        align="end"
      />
    </div>
  )
}
