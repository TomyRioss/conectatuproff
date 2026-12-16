import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ServiceCard } from "@/components/profesionales/ServiceCard";
import { SearchFilters } from "@/components/search/SearchFilters";
import { ProfCard, type ProfCardData } from "@/components/home/ProfCard";
import { avatarProxySrc } from "@/lib/avatar";
import { buildSearchTerms, matchesTerms } from "@/lib/search-match";
import type { Prisma } from "@/lib/generated/prisma/client";

export const dynamic = "force-dynamic";

export default async function BuscarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  // Un parámetro repetido (?servicio=a&servicio=b) llega como array: se toma el primero.
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const barrio = first(raw.barrio);
  const categoria = first(raw.categoria);
  const precioMin = first(raw.precioMin);
  const precioMax = first(raw.precioMax);
  const sort = first(raw.sort) ?? "relevancia";
  const servicio = first(raw.servicio)?.trim() || undefined;

  // El servicio puede venir como frase libre o como varias keywords de la búsqueda IA.
  // Términos normalizados (sin acentos, con raíz: "bailar" -> "bail") y OR entre ellos.
  // El match se hace en JS (acento-insensible; Prisma `insensitive` no ignora acentos).
  // `categoria` puede ser slug de Subcategory o de Category. Se resuelve el nombre del rubro
  // para el título y el filtro. Un slug inexistente se ignora en el título.
  const sub = categoria
    ? await prisma.subcategory.findUnique({ where: { slug: categoria }, select: { id: true, name: true } })
    : null;
  const cat =
    categoria && !sub
      ? await prisma.category.findUnique({ where: { slug: categoria }, select: { name: true } })
      : null;
  const rubroName = sub?.name ?? cat?.name ?? null;

  // Con rubro válido, `servicio` es solo respaldo y no filtra.
  const servicioTerms = rubroName ? [] : buildSearchTerms(servicio);

  // Pro archivado (pre-baneo del owner): isActive=false oculta sus servicios de la búsqueda.
  const professionalFilter: Prisma.ProfessionalWhereInput = { isActive: true, user: { isActive: true } };
  if (barrio) professionalFilter.location = { contains: barrio, mode: "insensitive" };

  const where: Prisma.ServiceWhereInput = {
    status: "ACTIVE",
    professional: professionalFilter,
    ...(categoria
      ? sub
        ? {
            AND: [
              {
                professional: {
                  OR: [{ specialty: { equals: sub.name, mode: "insensitive" } }, { subcategoryId: sub.id }],
                },
              },
            ],
          }
        : { category: { slug: categoria } }
      : {}),
    // Validar numéricos: un precioMin no numérico generaría NaN y un 500 de Prisma.
    ...(() => {
      const min = precioMin ? Number(precioMin) : NaN;
      const max = precioMax ? Number(precioMax) : NaN;
      if (!Number.isFinite(min) && !Number.isFinite(max)) return {};
      return {
        price: {
          ...(Number.isFinite(min) && min >= 0 ? { gte: min } : {}),
          ...(Number.isFinite(max) && max >= 0 ? { lte: max } : {}),
        },
      };
    })(),
  };

  const orderBy: Prisma.ServiceOrderByWithRelationInput[] = [
    { professional: { isPro: "desc" } },
    sort === "precio_asc" ? { price: "asc" } : sort === "precio_desc" ? { price: "desc" } : { createdAt: "desc" },
  ];

  const session = await auth();
  const userId = session?.user?.id;

  const candidates = await prisma.service.findMany({
    where,
    orderBy,
    include: { professional: { include: { user: { select: { username: true } } } }, category: true },
  });
  const services = candidates.filter((s) =>
    matchesTerms([s.title, s.description, s.professional.specialty, s.category?.name], servicioTerms)
  );

  // Profesionales que coinciden por profesión/categoría/subcategoría/bio pero sin servicio
  // activo que matchee (ej. recién registrados): también deben aparecer en la búsqueda.
  const hasPriceFilter = Boolean(precioMin || precioMax);
  let extraPros: ProfCardData[] = [];
  if ((servicioTerms.length > 0 || rubroName) && !hasPriceFilter) {
    const matchedProIds = new Set(services.map((s) => s.professionalId));
    const pros = await prisma.professional.findMany({
      where: {
        ...professionalFilter,
        user: { isActive: true, username: { not: null } },
        ...(categoria
          ? sub
            ? { OR: [{ specialty: { equals: sub.name, mode: "insensitive" as const } }, { subcategoryId: sub.id }] }
            : { OR: [{ categories: { some: { category: { slug: categoria } } } }, { subcategory: { category: { slug: categoria } } }] }
          : {}),
      },
      orderBy: [{ isPro: "desc" }, { rating: "desc" }],
      include: {
        user: { select: { username: true, image: true } },
        subcategory: { select: { name: true, category: { select: { name: true } } } },
        categories: { select: { category: { select: { name: true } } } },
        _count: { select: { reviews: true } },
        services: { where: { status: "ACTIVE" }, select: { price: true }, orderBy: { price: "asc" }, take: 1 },
      },
    });
    extraPros = pros
      .filter((p) => !matchedProIds.has(p.id))
      .filter((p) =>
        matchesTerms(
          [
            p.specialty,
            p.bio,
            `${p.firstName} ${p.lastName}`,
            p.subcategory?.name,
            p.subcategory?.category.name,
            ...p.categories.map((c) => c.category.name),
          ],
          servicioTerms
        )
      )
      .map((p, i) => ({
        slug: p.user.username as string,
        name: `${p.firstName} ${p.lastName}`,
        specialty: p.specialty ?? "",
        zone: p.location ?? "",
        rating: p.rating,
        reviews: p._count.reviews,
        priceFrom: p.services[0]?.price != null ? Number(p.services[0].price) : null,
        premium: p.isPro,
        verified: p.isVerified,
        initials: `${p.firstName[0] ?? ""}${p.lastName[0] ?? ""}`.toUpperCase(),
        color: String(i),
        avatarSrc: p.avatarUrl ? `/api/avatar?key=${encodeURIComponent(p.avatarUrl)}` : avatarProxySrc(p.user.image),
      }));
  }
  const totalCount = services.length + extraPros.length;

  const favoritedServiceIds = userId
    ? new Set(
        (
          await prisma.favorite.findMany({
            where: { userId, serviceId: { in: services.map((s) => s.id) } },
            select: { serviceId: true },
          })
        ).map((f) => f.serviceId)
      )
    : new Set<string | null>();

  const grouped = new Map<string, { name: string; services: typeof services }>();
  for (const service of services) {
    if (!service.category) continue;
    const key = service.category.id;
    if (!grouped.has(key)) grouped.set(key, { name: service.category.name, services: [] });
    grouped.get(key)!.services.push(service);
  }

  const tema = rubroName ?? servicio;
  const title =
    tema && barrio
      ? `Servicios de ${tema} en ${barrio}`
      : tema
        ? `Servicios de ${tema}`
        : barrio
          ? `Servicios en ${barrio}`
          : "Resultados de búsqueda";

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-brand-bg pb-20">
        <div className="max-w-7xl mx-auto px-4 pt-10">
          <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-brand-dark break-words" data-testid="buscar-titulo">
            {title}
          </h1>
          <div className="mt-6">
            <SearchFilters resultCount={totalCount} />
          </div>

          {totalCount === 0 ? (
            <p className="text-brand-gray mt-10 break-words" data-testid="buscar-vacio">
              {barrio
                ? `No encontramos profesionales en ${barrio}. Probá con otra zona o quitá filtros.`
                : categoria || precioMin || precioMax
                  ? "No encontramos profesionales con esos filtros. Probá quitando algún filtro."
                  : servicio
                    ? "No encontramos profesionales para tu búsqueda. Probá con otro término."
                    : "No encontramos profesionales."}
            </p>
          ) : (
            Array.from(grouped.values()).map((group) => (
              <section key={group.name} className="mt-10">
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-brand-dark mb-6">
                  {group.name}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {group.services.map((service) => (
                    <ServiceCard
                      key={service.id}
                      service={service}
                      handle={service.professional.user.username ?? ""}
                      initialFavorited={favoritedServiceIds.has(service.id)}
                      isPro={service.professional.isPro}
                    />
                  ))}
                </div>
              </section>
            ))
          )}

          {extraPros.length > 0 && (
            <section className="mt-10" data-testid="buscar-profesionales">
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-brand-dark mb-6">
                Profesionales
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {extraPros.map((pro) => (
                  <ProfCard key={pro.slug} pro={pro} />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
