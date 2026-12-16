"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { Briefcase, ChevronRight, Sparkles, Tag, LayoutGrid } from "lucide-react"
import { useRouter } from "next/navigation"
import { AISearchDialog } from "@/components/ui/AISearchDialog"
import RubroSelect from "@/components/search/RubroSelect"
import ProvinciaBarrioSelect from "@/components/search/ProvinciaBarrioSelect"

type Props = {
  subcategories: { name: string; slug: string }[]
}

export default function HeroSection({ subcategories }: Props) {
  const router = useRouter()
  const [barrio, setBarrio] = useState("")
  const [rubro, setRubro] = useState("")
  const [aiOpen, setAiOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const isDragging = useRef(false)
  const startX = useRef(0)
  const scrollLeft = useRef(0)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const checkScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    setCanScrollRight(el.scrollWidth - el.clientWidth - el.scrollLeft > 1)
  }, [])

  useEffect(() => {
    checkScroll()
    window.addEventListener("resize", checkScroll)
    return () => window.removeEventListener("resize", checkScroll)
  }, [checkScroll, subcategories])

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    isDragging.current = true
    startX.current = e.pageX - (scrollRef.current?.offsetLeft ?? 0)
    scrollLeft.current = scrollRef.current?.scrollLeft ?? 0
    scrollRef.current!.style.cursor = "grabbing"
  }, [])

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging.current) return
    e.preventDefault()
    const x = e.pageX - (scrollRef.current?.offsetLeft ?? 0)
    scrollRef.current!.scrollLeft = scrollLeft.current - (x - startX.current)
  }, [])

  const onMouseUp = useCallback(() => {
    isDragging.current = false
    if (scrollRef.current) scrollRef.current.style.cursor = "grab"
  }, [])

  function scrollCategories() {
    scrollRef.current?.scrollBy({ left: 200, behavior: "smooth" })
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (barrio) params.set("barrio", barrio)
    if (rubro) params.set("categoria", rubro)
    router.push(`/buscar?${params.toString()}`)
  }


  return (
    <section className="relative overflow-hidden pt-16 pb-20 px-4 min-h-[480px] sm:min-h-[640px] lg:min-h-[720px] flex items-center">
      {/* Video background */}
      <video
        src="/hero.mp4"
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
      />
      {/* Overlay */}
      <div className="absolute inset-0 bg-[#1A1A2E]/60" />

      <div className="relative z-10 w-full max-w-4xl mx-auto text-center">
        {/* Headline */}
        <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-10">
          Conecta a tú{" "}
          <span className="whitespace-nowrap"><span className="italic text-[#1EC97E]">profesional ideal</span>.</span>
        </h1>

        {/* Search bar */}
        <form
          onSubmit={handleSearch}
          className="bg-white rounded-2xl shadow-sm border border-gray-200 p-2 flex flex-col sm:flex-row gap-2 max-w-4xl mx-auto mb-12"
        >
          <div className="flex items-center gap-2 flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#F3F4F8]">
            <Briefcase size={18} className="text-brand-dark shrink-0" />
            <RubroSelect value={rubro} onChange={setRubro} hideIcon className="w-full h-full rounded-lg border-0 bg-transparent pl-0 focus-visible:ring-inset" />
          </div>

          <ProvinciaBarrioSelect
            barrio={barrio}
            onBarrioChange={setBarrio}
            className="sm:w-[428px] sm:shrink-0"
          />

          <div className="flex gap-2 sm:flex-row flex-col">
            <button
              type="submit"
              className="bg-[#1EC97E] text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 active:bg-[#1A1A2E] transition-colors whitespace-nowrap"
            >
              Buscar
            </button>
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="flex items-center justify-center gap-1.5 bg-[#6C5CE7] text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 transition-colors whitespace-nowrap"
            >
              <Sparkles size={14} />
              Buscar con IA
            </button>
          </div>
        </form>

        {/* Categories */}
        <div className="relative flex items-center w-fit max-w-2xl mx-auto">
          <div
            ref={scrollRef}
            className="flex-1 overflow-x-auto bg-white rounded-2xl shadow-sm border border-gray-200 select-none"
            style={{ scrollbarWidth: "none", cursor: "grab" }}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
            onScroll={checkScroll}
          >
            <div className="flex items-center gap-1 px-2 py-1.5 w-max">
              {subcategories.map((sub) => (
                <button
                  key={sub.slug}
                  onClick={() => router.push(`/buscar?categoria=${encodeURIComponent(sub.slug)}`)}
                  className="flex flex-col items-center justify-center gap-1 text-brand-dark text-sm font-medium px-4 py-1.5 min-h-[44px] rounded-xl hover:bg-brand-bg transition-all duration-200 whitespace-nowrap min-w-[88px]"
                >
                  <Tag size={20} className="text-brand-green" />
                  <span>{sub.name}</span>
                </button>
              ))}
              <div className="w-px h-8 bg-gray-200 mx-1 shrink-0" />
              <button
                onClick={() => router.push("/buscar")}
                className="flex flex-col items-center justify-center gap-1 text-brand-dark text-sm font-medium px-4 py-1.5 min-h-[44px] rounded-xl hover:bg-brand-bg hover:text-brand-violet transition-colors whitespace-nowrap min-w-[88px]"
              >
                <LayoutGrid size={20} />
                <span>Ver todos</span>
              </button>
            </div>
          </div>
          {canScrollRight && (
            <>
              <div className="absolute right-0 flex items-center justify-end w-20 h-full pointer-events-none rounded-r-2xl overflow-hidden">
                <div className="bg-gradient-to-l from-white via-white/80 to-transparent w-20 h-full" />
              </div>
              <button
                onClick={scrollCategories}
                className="absolute right-1 flex items-center justify-center w-7 h-full text-[#6B7280] hover:text-[#6C5CE7] transition-colors z-10"
                aria-label="Ver más categorías"
              >
                <ChevronRight size={16} />
              </button>
            </>
          )}
        </div>
      </div>

      <AISearchDialog
        open={aiOpen}
        onOpenChange={setAiOpen}
        onResult={({ categoria, servicio, zona }) => {
          if (categoria) {
            setRubro(categoria)
            if (zona) setBarrio(zona)
          } else if (servicio) {
            const params = new URLSearchParams({ servicio })
            if (zona) params.set("barrio", zona)
            router.push(`/buscar?${params.toString()}`)
          } else if (zona) {
            setBarrio(zona)
          }
        }}
      />
    </section>
  )
}
