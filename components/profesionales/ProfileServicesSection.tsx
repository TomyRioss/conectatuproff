import type { ComponentProps } from "react";
import { MessageCircle } from "lucide-react";
import { ServiceCard } from "./ServiceCard";
import { PackageCard } from "./PackageCard";

type ProfileServicesSectionProps = {
  firstName: string;
  username: string;
  isPro: boolean;
  services: ComponentProps<typeof ServiceCard>["service"][];
  packages: ComponentProps<typeof PackageCard>["pkg"][];
  favoritedServiceIds: Set<string | null>;
  /** Ancla del chat del perfil, usada por el estado vacío. */
  chatHref: string;
};

export function ProfileServicesSection({
  firstName,
  username,
  isPro,
  services,
  packages,
  favoritedServiceIds,
  chatHref,
}: ProfileServicesSectionProps) {
  const hasServices = services.length > 0;

  return (
    <section
      id="servicios"
      aria-labelledby="servicios-heading"
      className="scroll-mt-30 border-b border-gray-200 bg-white lg:scroll-mt-36"
    >
      <div className="mx-auto max-w-7xl px-4 py-8 lg:py-10">
        <h2 id="servicios-heading" className="font-display text-2xl font-bold text-brand-dark">
          Servicios
        </h2>

        {hasServices ? (
          <>
            <p className="mt-1 text-base text-brand-gray">Elegí un servicio y reservá tu turno con {firstName}.</p>
            <ul className="-mx-4 mt-5 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 xl:grid-cols-4">
              {services.map((service) => (
                <li key={service.id} className="w-[85%] shrink-0 snap-start only:w-full sm:w-auto">
                  <ServiceCard
                    service={service}
                    handle={username}
                    initialFavorited={favoritedServiceIds.has(service.id)}
                    isPro={isPro}
                  />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="mt-4 rounded-2xl border border-gray-200 bg-brand-bg p-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
            <p className="text-base text-brand-dark">
              {firstName} todavía no publicó servicios. Escribile y consultá qué ofrece.
            </p>
            <a
              href={chatHref}
              className="mt-4 inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-brand-violet px-5 text-sm font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-violet focus-visible:ring-offset-2 sm:mt-0"
            >
              <MessageCircle size={16} aria-hidden="true" />
              Enviar mensaje
            </a>
          </div>
        )}

        {packages.length > 0 && (
          <div className="mt-8">
            <h3 className="text-xl font-bold text-brand-dark">Packs de sesiones</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => (
                <PackageCard key={pkg.id} pkg={pkg} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
