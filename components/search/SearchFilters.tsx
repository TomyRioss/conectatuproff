"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import ZonaSelect from "@/components/search/ZonaSelect";
import { FiltersSheet } from "@/components/search/FiltersSheet";
import { FilterSelect, PriceRange, SortSelect } from "@/components/search/filter-controls";

type Category = { id: string; name: string; slug: string };

const DEFAULT_SORT = "relevancia";
const FILTER_KEYS = ["categoria", "barrio", "precioMin", "precioMax", "sort"] as const;

// Desktop: precio con estado local; se confirma al salir del campo (blur) o con Enter.
function InlinePrice({
  precioMin,
  precioMax,
  onCommit,
}: {
  precioMin: string;
  precioMax: string;
  onCommit: (next: { precioMin: string; precioMax: string }) => void;
}) {
  const [min, setMin] = useState(precioMin);
  const [max, setMax] = useState(precioMax);
  return (
    <PriceRange
      min={min}
      max={max}
      onMinChange={setMin}
      onMaxChange={setMax}
      onMinBlur={() => onCommit({ precioMin: min, precioMax: max })}
      onMaxBlur={() => onCommit({ precioMin: min, precioMax: max })}
      className="lg:w-32"
    />
  );
}

export function SearchFilters({ resultCount }: { resultCount: number }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    fetch("/api/categorias")
      .then((r) => r.json())
      .then(setCategories)
      .catch((err) => console.error("[SearchFilters] categorias", err));
  }, []);

  const sort = searchParams.get("sort") ?? DEFAULT_SORT;
  const categoria = searchParams.get("categoria") ?? "";
  const barrio = searchParams.get("barrio") ?? "";
  const precioMin = searchParams.get("precioMin") ?? "";
  const precioMax = searchParams.get("precioMax") ?? "";

  // Los filtros dentro del sheet (precio y orden) suman al badge; el total incluye categoría y ubicación.
  const sheetActive = (precioMin || precioMax ? 1 : 0) + (sort !== DEFAULT_SORT ? 1 : 0);
  const totalActive = sheetActive + (categoria ? 1 : 0) + (barrio ? 1 : 0);

  function updateParams(changes: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    router.push(`?${params.toString()}`);
  }

  function clearAll() {
    updateParams(Object.fromEntries(FILTER_KEYS.map((k) => [k, ""])));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 lg:gap-3">
        <FilterSelect
          aria-label="Categoría"
          value={categoria}
          onChange={(e) => updateParams({ categoria: e.target.value })}
          wrapperClassName="min-w-0 flex-1 lg:w-48 lg:flex-none"
        >
          <option value="">Categoría</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </FilterSelect>

        <div className="min-w-0 flex-1 lg:w-48 lg:flex-none">
          <ZonaSelect
            value={barrio}
            onChange={(v) => updateParams({ barrio: v })}
            hideIcon
            alignRight
            className="text-left !text-base sm:!text-sm"
          />
        </div>

        <div className="hidden lg:contents">
          <InlinePrice
            key={`${precioMin}|${precioMax}`}
            precioMin={precioMin}
            precioMax={precioMax}
            onCommit={(next) => {
              if (next.precioMin !== precioMin || next.precioMax !== precioMax) updateParams(next);
            }}
          />
          <div className="ml-auto flex items-center gap-2">
            <span className="text-sm text-brand-gray">Ordenar por:</span>
            <SortSelect
              value={sort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              wrapperClassName="w-52"
            />
          </div>
        </div>

        <div className="lg:hidden">
          <FiltersSheet
            values={{ precioMin, precioMax, sort }}
            activeCount={sheetActive}
            onApply={(next) => updateParams(next)}
            onClear={clearAll}
          />
        </div>
      </div>

      <div className="flex min-h-6 items-center justify-between gap-3">
        <p className="text-sm text-brand-gray">
          {resultCount} resultado{resultCount === 1 ? "" : "s"}
        </p>
        {totalActive > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-sm font-medium text-brand-dark underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-violet/30"
          >
            <X size={14} aria-hidden="true" />
            Limpiar filtros
          </button>
        )}
      </div>
    </div>
  );
}
