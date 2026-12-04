"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { PriceRange, SortSelect } from "@/components/search/filter-controls";

export type SheetFilters = { precioMin: string; precioMax: string; sort: string };

type Props = {
  values: SheetFilters;
  activeCount: number;
  onApply: (next: SheetFilters) => void;
  onClear: () => void;
};

// Mobile/tablet: agrupa precio y orden en un bottom sheet. Se aplica todo junto con "Aplicar".
export function FiltersSheet({ values, activeCount, onApply, onClear }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<SheetFilters>(values);

  function handleOpenChange(next: boolean) {
    if (next) setDraft(values);
    setOpen(next);
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={activeCount > 0 ? `Filtros, ${activeCount} activos` : "Filtros"}
          className="relative h-10 shrink-0 rounded-full border-gray-200 px-3 text-base sm:text-sm"
        >
          <SlidersHorizontal aria-hidden="true" />
          <span className="hidden sm:inline">Filtros</span>
          {activeCount > 0 && (
            <span
              data-testid="filters-badge"
              className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-violet px-1 text-xs font-semibold text-white"
            >
              {activeCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        onOpenAutoFocus={(e) => {
          // Evita abrir el teclado: el foco queda en el panel, no en el primer input.
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
      >
        <SheetHeader className="pr-10">
          <SheetTitle>Filtros</SheetTitle>
          <SheetDescription>Precio y orden de los resultados.</SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-5 overflow-y-auto py-1">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium text-brand-dark">Precio</legend>
            <div className="grid grid-cols-2 gap-2">
              <PriceRange
                min={draft.precioMin}
                max={draft.precioMax}
                onMinChange={(v) => setDraft((d) => ({ ...d, precioMin: v }))}
                onMaxChange={(v) => setDraft((d) => ({ ...d, precioMax: v }))}
              />
            </div>
          </fieldset>

          <div className="flex flex-col gap-2">
            <label htmlFor="sheet-sort" className="text-sm font-medium text-brand-dark">
              Ordenar por
            </label>
            <SortSelect
              id="sheet-sort"
              value={draft.sort}
              onChange={(e) => setDraft((d) => ({ ...d, sort: e.target.value }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-11 rounded-full border-gray-200"
            onClick={() => {
              onClear();
              setOpen(false);
            }}
          >
            Limpiar
          </Button>
          <Button
            type="button"
            className="h-11 rounded-full"
            onClick={() => {
              onApply(draft);
              setOpen(false);
            }}
          >
            Aplicar
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
