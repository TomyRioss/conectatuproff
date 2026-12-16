"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { Briefcase, Check, ChevronDown, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

type Sub = { id: string; name: string; slug: string };
type Rubro = { id: string; name: string; slug: string; subcategories: Sub[] };

interface Props {
  value: string;
  onChange: (slug: string) => void;
  className?: string;
  hideIcon?: boolean;
}

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

// Filtro de cmdk sin distinguir acentos ni mayúsculas. Solo busca en keywords (nombre y nombre del padre), no en value.
function accentFilter(_value: string, search: string, keywords?: string[]) {
  const q = norm(search);
  if (!q) return 1;
  const haystack = norm((keywords ?? []).join(" "));
  return haystack.includes(q) ? 1 : 0;
}

export default function RubroSelect({ value, onChange, className, hideIcon = false }: Props) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const descId = useId();
  const [rubros, setRubros] = useState<Rubro[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/categorias");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as Rubro[];
      setRubros(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("[RubroSelect] cargar rubros", err);
      toast.error("No se pudieron cargar los rubros", { id: "rubros-load-error" });
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const selectedName = useMemo(() => {
    if (!value) return "";
    for (const r of rubros) {
      if (r.slug === value) return r.name;
      const s = r.subcategories?.find((x) => x.slug === value);
      if (s) return s.name;
    }
    return "";
  }, [rubros, value]);

  function pick(slug: string) {
    onChange(slug);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-label="Rubro de servicios"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={open ? listId : undefined}
          aria-describedby={descId}
          className={cn(
            "@container relative flex h-10 w-full cursor-pointer items-center rounded-full border border-gray-200 bg-white pr-8 text-left text-sm text-brand-dark outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-violet/30",
            hideIcon ? "pl-3" : "pl-9",
            className
          )}
        >
          {!hideIcon && (
            <Briefcase
              size={14}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 shrink-0 text-brand-gray"
            />
          )}
          <span className={cn("min-w-0 flex-1 truncate", !selectedName && "text-brand-gray")}>
            {selectedName ? (
              <>
                <span className="sr-only @[11rem]:not-sr-only">Servicios de </span>
                {selectedName}
              </>
            ) : (
              "¿Qué servicio buscás?"
            )}
          </span>
          <ChevronDown
            size={14}
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-brand-dark transition-transform duration-200",
              open && "rotate-180"
            )}
          />
        </button>
      </PopoverTrigger>
      <span id={descId} className="sr-only">
        {selectedName ? `Rubro elegido: ${selectedName}` : "Ningún rubro elegido"}
      </span>
      <PopoverContent
        id={listId}
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-[280px] max-w-[calc(100vw-1.5rem)] overflow-hidden p-0"
      >
        {loading ? (
          <div className="flex items-center gap-2 px-3 py-6 text-sm text-brand-gray" role="status">
            <Loader2 size={14} className="animate-spin text-brand-violet" aria-hidden="true" />
            Cargando rubros...
          </div>
        ) : failed ? (
          <div className="flex flex-col items-start gap-3 px-3 py-4 text-sm text-brand-dark" role="alert">
            <p>No se pudieron cargar los rubros.</p>
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-brand-violet px-4 text-sm font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-brand-violet/30 lg:min-h-[36px]"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Reintentar
            </button>
          </div>
        ) : (
          <Command filter={accentFilter}>
            <CommandInput placeholder="Buscar rubro..." aria-label="Filtrar rubros" />
            <CommandList className="max-h-[300px]">
              <CommandEmpty>No hay rubros que coincidan.</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  value="__todos__"
                  keywords={["todos los servicios"]}
                  data-slug=""
                  role="option"
                  onSelect={() => pick("")}
                  className="text-brand-gray"
                >
                  <span className="min-w-0 flex-1 truncate">Todos los servicios</span>
                  {!value && <Check size={14} className="shrink-0 text-brand-dark" aria-hidden="true" />}
                </CommandItem>
              </CommandGroup>
              {rubros.map((r) => (
                <CommandGroup key={r.id}>
                  <CommandItem
                    value={`cat:${r.slug}`}
                    keywords={[r.name]}
                    data-slug={r.slug}
                    onSelect={() => pick(r.slug)}
                    className="font-medium"
                  >
                    <span className="min-w-0 flex-1 truncate">{r.name}</span>
                    {value === r.slug && <Check size={14} className="shrink-0 text-brand-dark" aria-hidden="true" />}
                  </CommandItem>
                  {r.subcategories?.map((s) => (
                    <CommandItem
                      key={s.id}
                      value={`sub:${s.slug}`}
                      keywords={[s.name, r.name]}
                      data-slug={s.slug}
                      onSelect={() => pick(s.slug)}
                      className="pl-7"
                    >
                      <span className="min-w-0 flex-1 truncate">{s.name}</span>
                      {value === s.slug && <Check size={14} className="shrink-0 text-brand-dark" aria-hidden="true" />}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        )}
      </PopoverContent>
    </Popover>
  );
}
