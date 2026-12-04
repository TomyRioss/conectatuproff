import Link from "next/link"
import { prisma } from "@/lib/prisma"
import CategoryCard from "./CategoryCard"

export default async function CategoriesSection() {
  const [allCategories, activeSpecialties] = await Promise.all([
    prisma.category.findMany({
      include: { subcategories: { orderBy: { name: "asc" } } },
      orderBy: { name: "asc" },
    }),
    prisma.professional.findMany({
      // Solo pros activos con al menos un servicio ACTIVE => rubro con servicio disponible real
      where: { isActive: true, user: { isActive: true }, services: { some: { status: "ACTIVE" } } },
      select: { specialty: true },
    }),
  ])

  const specialtySet = new Set(activeSpecialties.map((p) => p.specialty?.trim().toLowerCase()).filter(Boolean))

  const categories = allCategories
    .map((cat) => ({
      ...cat,
      subcategories: cat.subcategories.filter((sub) => specialtySet.has(sub.name.trim().toLowerCase())).slice(0, 15),
    }))
    .filter((cat) => cat.subcategories.length > 0)

  if (categories.length === 0) return null

  return (
    <section className="py-16 px-4 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="relative mb-10 text-center">
          <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-brand-dark">
            Explorá por rubro
          </h2>
          <Link
            href="/buscar"
            className="hidden sm:block absolute right-0 bottom-0 text-sm text-brand-gray hover:text-brand-violet transition-colors border-b border-gray-200 hover:border-brand-violet pb-0.5"
          >
            Ver todos →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {categories.map((cat) => (
            <CategoryCard
              key={cat.id}
              name={cat.name}
              slug={cat.slug}
              imageUrl={cat.imageUrl ?? null}
              subcategories={cat.subcategories}
            />
          ))}
        </div>

        <div className="mt-6 text-center sm:hidden">
          <Link href="/buscar" className="text-sm text-brand-gray hover:text-brand-violet transition-colors">
            Ver todas las categorías →
          </Link>
        </div>
      </div>
    </section>
  )
}
