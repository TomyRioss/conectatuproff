"use client";

import { useState } from "react";
import { PortfolioPost } from "@/components/profesionales/PortfolioPost";
import { PortfolioDetailDialog } from "@/components/profesionales/PortfolioDetailDialog";
import type { PostAuthor } from "@/components/profesionales/PortfolioPiece";

type PortfolioItem = {
  id: string;
  title: string | null;
  description: string | null;
  imageUrl: string;
  costMin: number | null;
  costMax: number | null;
  durationMin: number | null;
  durationMax: number | null;
  tags?: string[] | null;
  startedAt?: string | Date | null;
  images: { imageUrl: string; title: string | null }[];
};

const PAGE_SIZE = 6;

function chunk<T>(list: T[], size: number): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < list.length; i += size) pages.push(list.slice(i, i + size));
  return pages;
}

function keysOf(item: PortfolioItem) {
  const keys = item.images.length > 0 ? item.images.map((i) => i.imageUrl) : [item.imageUrl];
  return keys.filter(Boolean);
}

export function PortfolioGallery({ items, author }: { items: PortfolioItem[]; author: PostAuthor }) {
  const [selected, setSelected] = useState<PortfolioItem | null>(null);

  if (items.length === 0) return null;

  const scrollable = items.length > PAGE_SIZE;
  const pages = scrollable ? chunk(items, PAGE_SIZE) : [];

  const post = (item: PortfolioItem, className = "") => (
    <PortfolioPost
      key={item.id}
      data={{ ...item, keys: keysOf(item) }}
      author={author}
      onOpen={() => setSelected(item)}
      className={className}
    />
  );

  return (
    <section aria-labelledby="portfolio-heading" className="space-y-3">
      <div>
        <h2 id="portfolio-heading" className="text-xs font-semibold tracking-wide uppercase text-brand-gray">
          Publicaciones
        </h2>
        <p className="mt-1 text-xl font-bold text-brand-dark">Trabajos realizados</p>
        <p className="mt-1 text-sm text-brand-gray">Proyectos ya terminados para que veas cómo trabaja. No se contratan desde acá.</p>
      </div>

      {scrollable ? (
        // >6: cada bloque de 6 es una página 3x2 (xl); debajo de xl las cards van en un carrusel horizontal
        <div
          data-testid="portfolio-scroll"
          role="region"
          aria-label="Publicaciones, deslizá horizontalmente para ver más"
          tabIndex={0}
          className="-mx-4 flex w-0 min-w-[calc(100%+2rem)] snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-3 focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:outline-none xl:mx-0 xl:min-w-full xl:scroll-px-0 xl:px-0"
        >
          {pages.map((page, pageIndex) => (
            <div
              key={pageIndex}
              data-testid="portfolio-page"
              className="contents xl:grid xl:w-full xl:shrink-0 xl:snap-start xl:grid-cols-3 xl:grid-rows-2 xl:gap-4"
            >
              {page.map((item) => post(item, "w-[85%] shrink-0 snap-start sm:w-[calc(50%-0.5rem)] xl:w-auto"))}
            </div>
          ))}
        </div>
      ) : (
        <div
          data-testid="portfolio-grid"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {items.map((item) => post(item))}
        </div>
      )}

      <PortfolioDetailDialog
        item={
          selected && {
            ...selected,
            media:
              selected.images.length > 0
                ? selected.images.map((i) => ({ key: i.imageUrl, title: i.title }))
                : [{ key: selected.imageUrl, title: null }],
          }
        }
        author={author}
        onClose={() => setSelected(null)}
      />
    </section>
  );
}
