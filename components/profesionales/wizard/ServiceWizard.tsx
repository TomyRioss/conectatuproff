"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Check, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StepNombre } from "./StepNombre"
import { StepPrecio } from "./StepPrecio"
import { StepDisponibilidad } from "./StepDisponibilidad"
import { StepDescripcion } from "./StepDescripcion"
import { StepGaleria } from "./StepGaleria"
import { StepRevisar } from "./StepRevisar"
import type { ServiceProfessionalHeaderData } from "@/components/profesionales/ServiceProfessionalHeader"
import { STEPS, initialWizardState, type WizardState } from "./types"

function validateStep(step: number, state: WizardState) {
  if (step === 0) return state.title.trim().length > 0
  if (step === 1) return Number(state.price) > 0
  return true
}

function buildPayload(state: WizardState, videoUrl: string, isNew: boolean) {
  return {
    title: state.title,
    // null (no undefined): al editar, vaciar el campo tiene que borrar el valor guardado.
    description: state.description || null,
    price: state.price ? Number(state.price) : undefined,
    advancePercent: Number(state.advancePercent || 100),
    durationMin: state.durationMin ? Number(state.durationMin) : undefined,
    frequencyType: state.frequencyType || null,
    frequencyCount: state.frequencyType && state.frequencyType !== "UNICA" && state.frequencyCount ? Number(state.frequencyCount) : null,
    frequencyPeriods: state.frequencyType && state.frequencyType !== "UNICA" && state.frequencyPeriods ? Number(state.frequencyPeriods) : null,
    modality: state.modality || null,
    categoryId: state.categoryId || null,
    imageUrl: state.gallery[0]?.key || null,
    videoUrl: videoUrl || null,
    extraSessionPrice: state.extraSessionPrice ? Number(state.extraSessionPrice) : null,
    gallery: state.gallery.map(({ key, description }) => ({ key, description })),
    faqs: state.faqs.filter((f) => f.question.trim() && f.answer.trim()),
    // Solo en el alta: en un PATCH de edición, [] borra los packs guardados (el wizard no los edita).
    ...(isNew ? { sessionPackages: [] } : {}),
    availability: state.availability,
  }
}

export function ServiceWizard({
  serviceId,
  initialStatus,
  initialState,
  initialVideoUrl,
  professionalPreview,
  professionalServicesPreview,
}: {
  serviceId?: string
  initialStatus?: "ACTIVE" | "DRAFT" | "PAUSED"
  initialState?: WizardState
  initialVideoUrl?: string
  professionalPreview?: ServiceProfessionalHeaderData | null
  professionalServicesPreview?: { id: string; title: string; imageUrl: string | null }[]
} = {}) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [state, setState] = useState<WizardState>(() => ({
    ...initialWizardState,
    ...initialState,
    advancePercent: initialState?.advancePercent || initialWizardState.advancePercent,
  }))
  const [videoUrl, setVideoUrl] = useState(initialVideoUrl ?? "")
  const [publishing, setPublishing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [durationError, setDurationError] = useState(false)
  const [draftId, setDraftId] = useState<string | null>(serviceId ?? null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const skipNextAutosave = useRef(true)
  // Los guardados van en cola: así un autosave en vuelo no crea un borrador duplicado
  // ni llega después de publicar.
  const draftIdRef = useRef<string | null>(serviceId ?? null)
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve())
  const publishingRef = useRef(false)
  // Servicio ya publicado o pausado: sin autosave (lo pasaría a borrador y saldría del perfil).
  // Se guarda con "Guardar" y conserva su estado.
  const isEditing = Boolean(serviceId) && initialStatus !== "DRAFT"

  function update(patch: Partial<WizardState>) {
    setState((s) => ({ ...s, ...patch }))
    if (patch.durationMin !== undefined && Number(patch.durationMin) > 0) {
      setDurationError(false)
    }
  }

  function saveService(payload: Record<string, unknown>) {
    const id = draftIdRef.current
    return fetch(id ? `/api/profesional/servicios/${id}` : "/api/profesional/servicios", {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  }

  useEffect(() => {
    if (skipNextAutosave.current) {
      skipNextAutosave.current = false
      return
    }
    if (isEditing || !state.title.trim()) return

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      saveQueueRef.current = saveQueueRef.current.then(async () => {
        if (publishingRef.current) return
        setSaving(true)
        try {
          const res = await saveService({ ...buildPayload(state, videoUrl, !serviceId), status: "DRAFT" })
          const data = await res.json().catch(() => null)
          if (res.ok && data?.id) {
            draftIdRef.current = data.id
            setDraftId(data.id)
          }
        } catch (e) {
          // autosave silencioso: no interrumpe al usuario
          console.error("ServiceWizard autosave", e)
        } finally {
          setSaving(false)
        }
      })
    }, 900)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, videoUrl])

  function goNext() {
    if (step === 1 && !(Number(state.durationMin) > 0)) {
      setDurationError(true)
      const durationSelect = document.getElementById("durationMin")
      durationSelect?.focus()
      durationSelect?.scrollIntoView({ behavior: "smooth", block: "center" })
      return
    }

    if (!validateStep(step, state)) {
      toast.error(step === 0 ? "Ponele un nombre al servicio" : "Ingresá un precio válido")
      return
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  const failMessage = isEditing ? "No se pudieron guardar los cambios" : "No se pudo publicar el servicio"

  function goBack() {
    setStep((s) => Math.max(s - 1, 0))
  }

  async function publish() {
    if (!validateStep(0, state)) {
      setStep(0)
      toast.error("Ponele un nombre al servicio")
      return
    }
    if (!validateStep(1, state) || !(Number(state.durationMin) > 0)) {
      setStep(1)
      setDurationError(!(Number(state.durationMin) > 0))
      toast.error("Completá el precio y la duración")
      return
    }

    // Un autosave pendiente o en vuelo llegaría después y lo volvería a borrador.
    if (debounceRef.current) clearTimeout(debounceRef.current)
    publishingRef.current = true
    setPublishing(true)
    let saved = false
    try {
      await saveQueueRef.current
      const payload = { ...buildPayload(state, videoUrl, !serviceId),...(isEditing ? {} : { status: "ACTIVE" as const }) }
      const res = await saveService(payload)
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        toast.error(data?.error ?? failMessage)
        return
      }
      saved = true
      if (data?.id) draftIdRef.current = data.id
      toast.success(isEditing ? "Cambios guardados" : "Servicio publicado")
      router.push("/profesional/servicios")
      router.refresh()
    } catch (e) {
      console.error("ServiceWizard guardar", e)
      toast.error(failMessage)
    } finally {
      publishingRef.current = saved
      setPublishing(false)
    }
  }

  return (
    <div className={`mx-auto px-4 py-6 sm:px-6 sm:py-10 ${step === STEPS.length - 1 ? "max-w-7xl" : "max-w-4xl"}`}>
      <div className={`relative mx-auto flex w-full items-center justify-between mb-8 sm:mb-10 ${step === STEPS.length - 1 ? "max-w-4xl" : ""}`}>
        <div className="flex items-center gap-1 sm:gap-2 flex-1">
          {STEPS.map((label, i) => (
            <div key={label} className="flex items-center gap-1 sm:gap-2 flex-1">
              <button
                type="button"
                disabled={!isEditing}
                onClick={() => setStep(i)}
                aria-label={`Paso ${i + 1}: ${label}`}
                aria-current={i === step ? "step" : undefined}
                className="flex min-h-11 items-center gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green enabled:cursor-pointer"
              >
                <div
                  className={`h-7 w-7 sm:h-8 sm:w-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                    i < step
                      ? "bg-brand-green text-white"
                      : i === step
                      ? "bg-brand-dark text-white"
                      : "bg-gray-200 text-brand-gray"
                  }`}
                >
                  {i < step ? <Check size={14} /> : i + 1}
                </div>
                <span className={`text-sm font-medium hidden sm:inline ${i === step ? "text-brand-dark" : "text-brand-gray"}`}>
                  {label}
                </span>
              </button>
              {i < STEPS.length - 1 && <div className={`h-0.5 flex-1 ${i < step ? "bg-brand-green" : "bg-gray-200"}`} />}
            </div>
          ))}
        </div>
        {saving && (
          <span className="flex items-center gap-1.5 text-xs text-brand-gray ml-4 shrink-0 absolute right-4 sm:right-6 top-10">
            <Loader2 size={12} className="animate-spin" /> Guardando borrador...
          </span>
        )}
      </div>

      {step === 0 && <StepNombre state={state} update={update} />}
      {step === 1 && <StepPrecio state={state} update={update} durationError={durationError} />}
      {step === 2 && <StepDisponibilidad state={state} update={update} />}
      {step === 3 && <StepDescripcion state={state} update={update} showFaqs={Boolean(serviceId)} />}
      {step === 4 && <StepGaleria state={state} update={update} videoUrl={videoUrl} setVideoUrl={setVideoUrl} />}
      {step === 5 && (
        <StepRevisar
          state={state}
          videoUrl={videoUrl}
          professional={professionalPreview}
          serviceId={draftId ?? undefined}
          otherServices={professionalServicesPreview}
        />
      )}

      <div className={`flex items-center justify-between gap-2 mt-8 sm:mt-10 pt-4 sm:pt-6 border-t border-gray-200 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-brand-bg ${step === STEPS.length - 1 ? "mx-auto max-w-7xl" : "max-w-2xl sticky bottom-0 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 sm:static"}`}>
        {step > 0 ? (
          <Button type="button" variant="outline" onClick={goBack} className="border-gray-200 text-brand-dark min-h-[48px] sm:min-h-0">
            Atrás
          </Button>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2 sm:gap-3">
          {(!isEditing || step === 0) && (
            <Button type="button" variant="ghost" onClick={() => router.push("/profesional/servicios")} className="text-brand-gray hover:text-brand-dark min-h-[48px] sm:min-h-0">
              Cancelar
            </Button>
          )}
          {step < STEPS.length - 1 && (
            <Button type="button" variant={isEditing ? "outline" : "default"} onClick={goNext} className="min-h-[48px] sm:min-h-0">
              Continuar
            </Button>
          )}
          {isEditing ? (
            <Button type="button" onClick={publish} disabled={publishing} className="min-h-[48px] sm:min-h-0">
              {publishing ? "Guardando..." : "Guardar"}
            </Button>
          ) : step === STEPS.length - 1 && (
            <Button type="button" onClick={publish} disabled={publishing} className="bg-brand-green text-white hover:opacity-90 min-h-[48px] sm:min-h-0">
              {publishing ? "Publicando..." : "Publicar servicio"}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
