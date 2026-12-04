"use client";

import type { ComponentProps, ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { PriceInput } from "@/components/ui/price-input";
import { cn } from "@/lib/utils";

export const SORT_OPTIONS = [
  { value: "relevancia", label: "Relevancia" },
  { value: "recientes", label: "Más recientes" },
  { value: "precio_asc", label: "Precio: menor a mayor" },
  { value: "precio_desc", label: "Precio: mayor a menor" },
];

// Estilo único para todos los controles de filtro: mismo alto, radio y tipografía.
export const FILTER_CONTROL =
  "h-10 w-full rounded-full border border-gray-200 bg-white text-base sm:text-sm text-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-violet/30";

type FilterSelectProps = ComponentProps<"select"> & { wrapperClassName?: string; children: ReactNode };

export function FilterSelect({ className, wrapperClassName, children, ...props }: FilterSelectProps) {
  return (
    <div className={cn("relative", wrapperClassName)}>
      <select {...props} className={cn(FILTER_CONTROL, "appearance-none cursor-pointer truncate pl-3 pr-8", className)}>
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        size={14}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-brand-dark"
      />
    </div>
  );
}

export function SortSelect(props: Omit<ComponentProps<typeof FilterSelect>, "children">) {
  return (
    <FilterSelect aria-label="Ordenar por" {...props}>
      {SORT_OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </FilterSelect>
  );
}

type PriceRangeProps = {
  min: string;
  max: string;
  onMinChange: (v: string) => void;
  onMaxChange: (v: string) => void;
  onMinBlur?: () => void;
  onMaxBlur?: () => void;
  className?: string;
};

export function PriceRange({ min, max, onMinChange, onMaxChange, onMinBlur, onMaxBlur, className }: PriceRangeProps) {
  const inputClass = cn(FILTER_CONTROL, "px-3 focus-visible:ring-offset-0", className);
  const commitOnEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") e.currentTarget.blur();
  };
  return (
    <>
      <PriceInput
        placeholder="Precio mín."
        aria-label="Precio mínimo"
        value={min}
        onValueChange={onMinChange}
        onBlur={onMinBlur}
        onKeyDown={commitOnEnter}
        className={inputClass}
      />
      <PriceInput
        placeholder="Precio máx."
        aria-label="Precio máximo"
        value={max}
        onValueChange={onMaxChange}
        onBlur={onMaxBlur}
        onKeyDown={commitOnEnter}
        className={inputClass}
      />
    </>
  );
}
