import { prisma } from "@/lib/prisma";
import { avatarProxySrc } from "@/lib/avatar";
import { auth } from "@/lib/auth";
import { notFound } from "next/navigation";
import { ProfileHeader } from "@/components/profesionales/ProfileHeader";
import { IntroVideo } from "@/components/profesionales/IntroVideo";
import { AboutSection } from "@/components/profesionales/AboutSection";
import { PortfolioGallery } from "@/components/profesionales/PortfolioGallery";
import { FormacionSection } from "@/components/profesionales/FormacionSection";
import { ProfileSectionNav } from "@/components/profesionales/ProfileSectionNav";
import { ProfileServicesSection } from "@/components/profesionales/ProfileServicesSection";
import { ContactCard } from "@/components/profesionales/ContactCard";
import { ChatWidget } from "@/components/profesionales/ChatWidget";
import { ReviewsList } from "@/components/profesionales/ReviewsList";

export default async function ProfesionalProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username: rawUsername } = await params;
  const username = rawUsername.replace(/^@/, "");

  // Explicit select: NEVER serialize the whole Professional row to the client —
  // it contains googleAccessToken/RefreshToken, dni, dniPhotoFront/Back, phone, mpPreapprovalId.
  const pro = await prisma.professional.findFirst({
    where: { isActive: true, user: { username, isActive: true } },
    select: {
      id: true,
      userId: true,
      firstName: true,
      lastName: true,
      avatarUrl: true,
      bio: true,
      videoUrl: true,
      specialty: true,
      location: true,
      isVerified: true,
      isPro: true,
      rating: true,
      user: { select: { image: true, dniStatus: true } },
      subcategory: { select: { name: true } },
      services: { where: { status: "ACTIVE" }, orderBy: { createdAt: "asc" } },
      portfolio: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          title: true,
          description: true,
          imageUrl: true,
          costMin: true,
          costMax: true,
          durationMin: true,
          durationMax: true,
          images: {
            orderBy: { order: "asc" },
            select: { imageUrl: true, title: true },
          },
        },
      },
      packages: { where: { isActive: true }, orderBy: { createdAt: "asc" } },
      reviews: {
        orderBy: { createdAt: "desc" },
        include: { client: { select: { firstName: true, lastName: true } } },
      },
      _count: { select: { educations: true, certifications: true } },
    },
  });

  if (!pro) notFound();

  const session = await auth();
  const userId = session?.user?.id;
  const [isFavorited, favoritedServiceIds] = userId
    ? await Promise.all([
        prisma.favorite.findUnique({
          where: { userId_professionalId: { userId, professionalId: pro.id } },
        }).then(Boolean),
        prisma.favorite.findMany({
          where: { userId, serviceId: { in: pro.services.map((s) => s.id) } },
          select: { serviceId: true },
        }).then((rows) => new Set(rows.map((r) => r.serviceId))),
      ])
    : [false, new Set<string | null>()];

  const avatarSrc = pro.avatarUrl
    ? `/api/avatar?key=${encodeURIComponent(pro.avatarUrl)}`
    : avatarProxySrc(pro.user.image);

  const reviewCount = pro.reviews.length;
  const avgRating =
    reviewCount > 0
      ? pro.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
      : pro.rating;

  return (
    <main className="min-h-screen bg-brand-bg pb-28">
      <div className="max-w-7xl mx-auto px-4 mt-6 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 lg:gap-8">
        <div className="min-w-0">
          <ProfileHeader
            pro={{
              userId: pro.userId,
              firstName: pro.firstName,
              lastName: pro.lastName,
              specialty: pro.specialty,
              location: pro.location,
              isVerified: pro.isVerified,
              isPro: pro.isPro,
              subcategory: pro.subcategory,
              dniVerified: pro.user.dniStatus === "APPROVED",
            }}
            username={username}
            avatarSrc={avatarSrc}
            avgRating={avgRating}
            reviewCount={reviewCount}
          />
        </div>

        <div className="lg:self-start">
          <ContactCard
            name={`${pro.firstName} ${pro.lastName}`}
            specialty={pro.specialty ?? pro.subcategory?.name ?? null}
            avatarSrc={avatarSrc}
            professionalId={pro.id}
            initialFavorited={isFavorited}
            username={username}
            hasServices={pro.services.length > 0}
          />
        </div>
      </div>

      <ProfileSectionNav
        serviceCount={pro.services.length}
        bookingHref={pro.services.length > 0 ? `/perfil/profesional/${username}/agendar` : undefined}
      />

      <ProfileServicesSection
        firstName={pro.firstName}
        username={username}
        isPro={pro.isPro}
        services={pro.services.map((s) => ({ ...s, price: s.price?.toString() ?? null }))}
        packages={pro.packages.map((p) => ({
          ...p,
          price: p.price.toString(),
          originalPrice: p.originalPrice.toString(),
        }))}
        favoritedServiceIds={favoritedServiceIds}
        chatHref="#mensajes"
      />

      <section
        id="profesional"
        aria-labelledby="profesional-heading"
        className="scroll-mt-30 lg:scroll-mt-36"
      >
        <div className="max-w-7xl mx-auto px-4 pt-8 lg:pt-10 space-y-6">
          <h2 id="profesional-heading" className="font-display text-2xl font-bold text-brand-dark">
            Sobre {pro.firstName}
          </h2>

          <AboutSection bio={pro.bio} />
          <PortfolioGallery
            items={pro.portfolio}
            author={{ name: `${pro.firstName} ${pro.lastName}`.trim(), username, avatarSrc }}
          />
          <IntroVideo name={pro.firstName} videoUrl={pro.videoUrl} />
          <FormacionSection
            username={username}
            educationCount={pro._count.educations}
            certificationCount={pro._count.certifications}
          />

          <section>
            <h2 className="text-xs font-semibold tracking-wide uppercase text-brand-gray mb-2">
              Reseñas
            </h2>
            <h3 className="text-xl font-bold text-brand-dark mb-4">
              Opiniones de clientes
            </h3>
            <div className="bg-white rounded-2xl border border-gray-200 p-6">
              <ReviewsList reviews={pro.reviews} />
            </div>
          </section>
        </div>

        <div id="mensajes" className="scroll-mt-30 lg:scroll-mt-36">
          <ChatWidget
            name={`${pro.firstName} ${pro.lastName}`}
            professionalId={pro.id}
            username={username}
            avatarSrc={avatarSrc}
          />
        </div>
      </section>
    </main>
  );
}
