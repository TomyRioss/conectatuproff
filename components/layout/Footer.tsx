import FooterBrand from "./footer/FooterBrand"
import FooterLinkGroup from "./footer/FooterLinkGroup"
import { FOOTER_GROUPS } from "./footer/footerLinks"

// pb-28 (mobile): deja libre el botón flotante "Ayuda" (fixed, ~68px + safe-area).
// sm+: el botón queda a la derecha; la barra inferior reserva ese lado (sm:pr-36).
export default function Footer() {
  return (
    <footer className="bg-brand-dark text-white pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-6">
      <div className="h-[3px] bg-gradient-to-r from-brand-green via-brand-violet to-brand-green" />
      <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:pt-14">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-[1.9fr_1fr_1fr_1fr] lg:gap-x-10">
          <div className="col-span-2 lg:col-span-1">
            <FooterBrand />
          </div>
          {FOOTER_GROUPS.map((g) => (
            <FooterLinkGroup key={g.title} group={g} />
          ))}
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 text-xs text-white/60 sm:pr-36">
          <p>© {new Date().getFullYear()} ConectaTuProff. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  )
}
