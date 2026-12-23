"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";

type SectionId = "servicios" | "profesional";

export function ProfileSectionNav({ serviceCount, bookingHref }: { serviceCount: number; bookingHref?: string }) {
  const navRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState<SectionId>("servicios");
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const nav = navRef.current;
      const professional = document.getElementById("profesional");
      if (!nav || !professional) return;

      // "Agendar" solo con la barra ya fija: arriba competiría con el CTA de la tarjeta de contacto.
      const stickyTop = parseFloat(getComputedStyle(nav).top);
      setStuck(window.scrollY > 0 && nav.getBoundingClientRect().top <= stickyTop + 1);

      // El margen absorbe la diferencia entre scroll-margin y la altura real de las barras.
      const line = nav.getBoundingClientRect().bottom + 16;
      const root = document.documentElement;
      const atBottom = window.scrollY > 0 && window.scrollY + window.innerHeight >= root.scrollHeight - 2;
      setActive(atBottom || professional.getBoundingClientRect().top <= line ? "profesional" : "servicios");
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const items = [
    { id: "servicios", label: `Servicios (${serviceCount})`, Icon: CalendarCheck },
    { id: "profesional", label: "Profesional", Icon: UserRound },
  ] as const;

  return (
    <nav
      ref={navRef}
      aria-label="Secciones del perfil"
      className="sticky top-18 z-30 mt-6 border-y border-gray-200 bg-white lg:top-24"
    >
      <div className="mx-auto flex max-w-7xl items-center sm:px-4">
        <ul className="flex flex-1 sm:gap-2">
          {items.map(({ id, label, Icon }) => (
            <li key={id} className="flex-1 sm:flex-none">
              <a
                href={`#${id}`}
                aria-current={active === id ? "location" : undefined}
                className="flex h-12 items-center justify-center gap-2 border-b-[3px] border-transparent px-4 text-base font-medium text-brand-gray transition-colors hover:text-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-violet aria-[current=location]:border-brand-violet aria-[current=location]:font-semibold aria-[current=location]:text-brand-dark"
              >
                <Icon size={18} aria-hidden="true" />
                {label}
              </a>
            </li>
          ))}
        </ul>
        {bookingHref && stuck && (
          <Button asChild className="ml-4 hidden shrink-0 lg:inline-flex">
            <Link href={bookingHref}>Agendar</Link>
          </Button>
        )}
      </div>
    </nav>
  );
}
