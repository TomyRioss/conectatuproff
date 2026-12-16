"use client";

import { useEffect, useState } from "react";
import { PortfolioMedia, isVideoKey } from "@/components/profesionales/PortfolioMedia";
import {
  PieceFacts,
  PieceNoMedia,
  PieceTags,
  PostHeader,
  authorHandle,
  type PostAuthor,
} from "@/components/profesionales/PortfolioPiece";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";

export type PortfolioDetail = {
  title: string | null;
  description: string | null;
  costMin: number | null;
  costMax: number | null;
  durationMin: number | null;
  durationMax: number | null;
  tags?: string[] | null;
  startedAt?: string | Date | null;
  media: { key: string; title: string | null }[];
};

export function formatRange(min: number | null, max: number | null, format: (value: number) => string) {
  if (min == null && max == null) return null;
  if (min == null) return format(max!);
  if (max == null || max === min) return format(min);
  return `${format(min)}-${format(max)}`;
}

// punto del puntero en % del elemento: origen del zoom
function pointOf(e: React.MouseEvent<HTMLElement> | React.PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  return {
    x: Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)),
    y: Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)),
  };
}

// El post abierto: móvil apilado (cabecera, imagen, pie); escritorio imagen a la izquierda y cabecera + pie a la derecha.
export function PortfolioDetailDialog({
  item,
  author,
  onClose,
}: {
  item: PortfolioDetail | null;
  author: PostAuthor;
  onClose: () => void;
}) {
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => {
      setCurrent(api.selectedScrollSnap());
      setZoom(null);
    };
    onSelect();
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  return (
    <Dialog
      open={!!item}
      onOpenChange={(open) => {
        if (open) return;
        setZoom(null);
        onClose();
      }}
    >
      <DialogContent className="gap-y-3 sm:max-w-4xl md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-x-6 md:gap-y-3 md:items-start md:grid-rows-[auto_1fr]">
        {item && (
          <>
            <div className="-ml-3 pr-10 md:col-start-2 md:row-start-1">
              <PostHeader author={author} />
              <DialogDescription className="sr-only">Detalles de un trabajo ya realizado</DialogDescription>
            </div>

            <div className="min-w-0 space-y-3 md:col-start-1 md:row-span-2 md:row-start-1">
              {item.media.length === 0 ? (
                <div className="relative aspect-square overflow-hidden rounded-xl">
                  <PieceNoMedia />
                </div>
              ) : (
                <Carousel setApi={setApi} opts={{ watchDrag: !zoom }} className="w-full min-w-0">
                  <CarouselContent>
                    {item.media.map(({ key, title }, i) => (
                      <CarouselItem key={key}>
                        <div
                          className={`relative aspect-square overflow-hidden rounded-xl bg-gray-100 ${
                            isVideoKey(key) ? "" : zoom ? "cursor-zoom-out touch-none" : "cursor-zoom-in"
                          }`}
                          onClick={isVideoKey(key) ? undefined : (e) => (zoom ? setZoom(null) : setZoom(pointOf(e)))}
                          onPointerMove={zoom ? (e) => setZoom(pointOf(e)) : undefined}
                        >
                          <div
                            className="absolute inset-0 transition-transform duration-200"
                            style={zoom ? { transform: "scale(2.5)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
                          >
                            <PortfolioMedia
                              mediaKey={key}
                              alt={title || `${item.title || "Trabajo realizado"} (${i + 1} de ${item.media.length})`}
                              controls
                              contain
                              className="absolute inset-0"
                            />
                          </div>
                          {title && (
                            <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-brand-dark/80 via-brand-dark/30 to-transparent px-4 pb-3 pt-8 text-sm font-medium text-white">
                              {title}
                            </p>
                          )}
                        </div>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                  {item.media.length > 1 && (
                    <>
                      <CarouselPrevious className="left-2 h-10 w-10 bg-white/90 border-gray-200 text-brand-dark shadow disabled:opacity-0" />
                      <CarouselNext className="right-2 h-10 w-10 bg-white/90 border-gray-200 text-brand-dark shadow disabled:opacity-0" />
                      <span className="absolute top-2 right-2 rounded-full bg-brand-dark/70 px-2.5 py-0.5 text-xs font-medium text-white">
                        {current + 1} / {item.media.length}
                      </span>
                    </>
                  )}
                </Carousel>
              )}
              {item.media.length > 1 && (
                <div className="flex justify-center gap-1.5">
                  {item.media.map(({ key }, i) => (
                    <button
                      key={key}
                      type="button"
                      aria-label={`Ver archivo ${i + 1}`}
                      aria-current={i === current}
                      onClick={() => api?.scrollTo(i)}
                      className={`h-2 cursor-pointer rounded-full transition-all focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:outline-none ${i === current ? "w-5 bg-brand-dark" : "w-2 bg-gray-300"}`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-2 md:col-start-2 md:row-start-2">
              {item.title ? (
                <DialogTitle className="text-sm font-normal leading-snug">
                  <span className="font-semibold">{authorHandle(author)}</span> {item.title}
                </DialogTitle>
              ) : (
                <DialogTitle className="sr-only">Trabajo realizado</DialogTitle>
              )}
              {item.description && (
                <p className="whitespace-pre-line text-sm leading-relaxed text-brand-gray">{item.description}</p>
              )}
              <PieceTags tags={item.tags} />
              <PieceFacts
                costMin={item.costMin}
                costMax={item.costMax}
                durationMin={item.durationMin}
                durationMax={item.durationMax}
                startedAt={item.startedAt}
              />
              <p className="mt-1 border-t border-gray-200 pt-3 text-xs text-brand-gray">
                Es un trabajo ya realizado: no se contrata desde acá.
              </p>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
