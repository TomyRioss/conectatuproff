"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { CircleCheck, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PriceInput } from "@/components/ui/price-input"
import { SelectNative } from "@/components/ui/select-native"
import type { Category } from "@/components/profesionales/wizard/types"

type Errors = Partial<Record<"title" | "categoryId" | "price" | "durationMin", string>>

const SELECT_CLASS =
  "w-full h-12 sm:h-10 rounded-md border border-gray-300 bg-white px-3 text-base sm:text-sm text-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2 aria-[invalid=true]:border-red-600"

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return <p id={id} role="alert" className="text-sm text-red-600">{message}</p>
}

/** Alta corta del primer servicio: solo lo necesario para publicarlo. Fotos y horarios se agregan después. */
export function FirstServiceDialog({
  open,
  onOpenChange,
  onCreated,
  username,
  firstName,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: () => void
  username: string
  firstName: string
}) {
  const [title, setTitle] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [price, setPrice] = useState("")
  const [durationMin, setDurationMin] = useState("")
  const [categories, setCategories] = useState<Category[]>([])
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const [createdId, setCreatedId] = useState<string | null>(null)
  const openerRef = useRef<Element | null>(null)

  useEffect(() => {
    if (!open) return
    let active = true
    fetch("/api/categorias")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then((data) => { if (active) setCategories(Array.isArray(data) ? data : []) })
      .catch((e) => {
        console.error("FirstServiceDialog categorias", e)
        toast.error("No pudimos cargar las categorías. Podés elegirla después, al editar el servicio.")
      })
    return () => { active = false }
  }, [open])

  function clearError(field: keyof Errors) {
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (saving) return

    const next: Errors = {}
    if (!title.trim()) next.title = "Escribí el nombre del servicio."
    if (categories.length > 0 && !categoryId) next.categoryId = "Elegí una categoría."
    if (!(Number(price) > 0)) next.price = "Ingresá un precio mayor a $0."
    if (!durationMin) next.durationMin = "Elegí cuánto dura."
    setErrors(next)
    const firstInvalid = Object.keys(next)[0]
    if (firstInvalid) {
      document.getElementById(`first-service-${firstInvalid}`)?.focus()
      return
    }

    setSaving(true)
    try {
      const res = await fetch("/api/profesional/servicios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          categoryId: categoryId || undefined,
          price: Number(price),
          durationMin: Number(durationMin),
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.id) {
        toast.error(data?.error ?? "No se pudo publicar el servicio. Intentá de nuevo.")
        return
      }
      setCreatedId(data.id)
      onCreated()
    } catch (err) {
      console.error("FirstServiceDialog crear", err)
      toast.error("No se pudo publicar el servicio. Revisá tu conexión e intentá de nuevo.")
    } finally {
      setSaving(false)
    }
  }

  // No hay DialogTrigger: sin esto el foco cae en <body> al cerrar.
  function restoreFocus(e: Event) {
    e.preventDefault()
    const opener = openerRef.current
    const target = opener instanceof HTMLElement && opener !== document.body && opener.isConnected
      ? opener
      : document.querySelector<HTMLElement>("#mis-servicios button, #mis-servicios a")
    target?.focus()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="[&>button]:h-11 [&>button]:w-11 [&>button]:right-3 [&>button]:top-3"
        onOpenAutoFocus={() => { openerRef.current = document.activeElement }}
        onCloseAutoFocus={restoreFocus}
      >
        {createdId ? (
          <div className="flex flex-col gap-5">
            <DialogHeader className="text-left">
              <CircleCheck size={36} className="mb-2 text-brand-green" aria-hidden="true" />
              <DialogTitle className="font-display text-xl leading-snug">Tu servicio ya está publicado</DialogTitle>
              <DialogDescription>
                Los clientes ya pueden reservar “{title.trim()}”. Con fotos y una descripción se entiende mejor qué ofrecés.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2 sm:flex-row-reverse">
              <Button asChild className="min-h-12 sm:min-h-11">
                <Link ref={(el) => el?.focus()} href={`/profesional/servicios/${createdId}/editar`}>Agregar fotos y descripción</Link>
              </Button>
              <Button asChild variant="outline" className="min-h-12 sm:min-h-11">
                <Link href={`/perfil/profesional/${username}`}>Ver mi perfil público</Link>
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <DialogHeader className="pr-10 text-left">
              <DialogTitle className="font-display text-xl leading-snug">{firstName}, creá tu primer servicio</DialogTitle>
              <DialogDescription>
                Es lo que tus clientes van a reservar. Podés cambiarlo cuando quieras.
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="first-service-title">Nombre del servicio</Label>
              <Input
                id="first-service-title"
                value={title}
                maxLength={80}
                placeholder="Ej: Clase de pilates individual"
                onChange={(e) => { setTitle(e.target.value); clearError("title") }}
                aria-invalid={!!errors.title}
                aria-describedby={errors.title ? "first-service-title-error" : undefined}
                className="h-12 aria-[invalid=true]:border-red-600 sm:h-10"
              />
              <FieldError id="first-service-title-error" message={errors.title} />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="first-service-categoryId">Categoría</Label>
              <SelectNative
                id="first-service-categoryId"
                value={categoryId}
                onChange={(e) => { setCategoryId(e.target.value); clearError("categoryId") }}
                aria-invalid={!!errors.categoryId}
                aria-describedby={errors.categoryId ? "first-service-categoryId-error" : undefined}
                className={SELECT_CLASS}
              >
                <option value="">Elegí una categoría</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </SelectNative>
              <FieldError id="first-service-categoryId-error" message={errors.categoryId} />
            </div>

            <div className="grid grid-cols-2 items-start gap-3">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="first-service-price">Precio (ARS)</Label>
                <PriceInput
                  id="first-service-price"
                  value={price}
                  placeholder="Ej: $20.000"
                  onValueChange={(v) => { setPrice(v); clearError("price") }}
                  aria-invalid={!!errors.price}
                  aria-describedby={errors.price ? "first-service-price-error" : undefined}
                  className="h-12 aria-[invalid=true]:border-red-600 sm:h-10"
                />
                <FieldError id="first-service-price-error" message={errors.price} />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="first-service-durationMin">Duración</Label>
                <SelectNative
                  id="first-service-durationMin"
                  value={durationMin}
                  onChange={(e) => { setDurationMin(e.target.value); clearError("durationMin") }}
                  aria-invalid={!!errors.durationMin}
                  aria-describedby={errors.durationMin ? "first-service-durationMin-error" : undefined}
                  className={SELECT_CLASS}
                >
                  <option value="">Elegí</option>
                  <option value="60">1 hora</option>
                  <option value="120">2 horas</option>
                  <option value="180">3 horas</option>
                </SelectNative>
                <FieldError id="first-service-durationMin-error" message={errors.durationMin} />
              </div>
            </div>

            <div className="mt-1 flex flex-col gap-2 sm:flex-row-reverse">
              <Button type="submit" disabled={saving} className="min-h-12 sm:min-h-11">
                {saving && <Loader2 className="animate-spin" />}
                {saving ? "Publicando..." : "Publicar servicio"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={saving} className="min-h-12 text-brand-gray sm:min-h-11">
                Lo hago después
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
