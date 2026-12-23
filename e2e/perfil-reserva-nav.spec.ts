import { test, expect, type Page } from '@playwright/test'

// Perfil público: atajo "Agendar" en la navegación "Secciones del perfil" (solo desde 1024 px).
// Regla: solo lectura, sin login y sin escrituras en DB.

const PROFILE = '/perfil/profesional'
let cached: string | null | undefined

/** Primer perfil público con servicios activos. */
async function findWithServices(page: Page) {
  if (cached !== undefined) return cached
  // Un error del servidor debe fallar el test, no convertirse en un skip.
  const getOk = async (url: string) => {
    let html = ''
    await expect(async () => {
      const res = await page.request.get(url, { timeout: 60_000 })
      expect(res.status(), url).toBe(200)
      html = await res.text()
    }).toPass({ timeout: 60_000 })
    return html
  }
  const list = await getOk('/explore/profesionales')
  const slugs = [...new Set([...list.matchAll(/href="\/perfil\/profesional\/([^"/]+)"/g)].map((m) => m[1]))]
  expect(slugs.length, 'profesionales en el listado').toBeGreaterThan(0)
  for (const slug of slugs.slice(0, 12)) {
    if ((await getOk(`${PROFILE}/${slug}`)).includes(`href="/${slug}/servicios/`)) return (cached = slug)
  }
  return (cached = null)
}

async function openWithServices(page: Page) {
  const slug = await findWithServices(page)
  test.skip(!slug, 'Ningún profesional con servicios activos')
  await page.goto(`${PROFILE}/${slug}`)
  return slug!
}

// Siempre dentro de la nav: las tarjetas de servicio tienen sus propios "Agendar".
const sectionNav = (page: Page) => page.getByRole('navigation', { name: 'Secciones del perfil' })
const bookLink = (page: Page) => sectionNav(page).getByRole('link', { name: 'Agendar', exact: true })

/** Baja hasta la sección Profesional: la barra queda fija arriba. */
async function scrollDown(page: Page) {
  await page.locator('#profesional').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
}

test.describe('Perfil público — Agendar en la navegación (escritorio)', () => {
  test.describe.configure({ timeout: 120_000 })
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 1024, 'Solo desde 1024 px')

  test('aparece solo con la barra fija y no cambia su alto', async ({ page }) => {
    await openWithServices(page)
    await expect(sectionNav(page)).toBeVisible()
    await expect(bookLink(page)).toHaveCount(0)
    const height = (await sectionNav(page).boundingBox())!.height

    // La hidratación puede llegar después del primer scroll; el listener recalcula al montar.
    await scrollDown(page)
    await expect(bookLink(page)).toBeVisible()
    expect((await sectionNav(page).boundingBox())!.height).toBe(height)

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await expect(bookLink(page)).toHaveCount(0)
  })

  test('sigue a la vista en la sección Profesional y lleva a la reserva', async ({ page }) => {
    const slug = await openWithServices(page)
    await scrollDown(page)
    await expect(bookLink(page)).toBeInViewport({ ratio: 1 })
    await expect(bookLink(page)).toHaveAttribute('href', `${PROFILE}/${slug}/agendar`)
  })

  test('mide 40 px o más y no se solapa con las pestañas', async ({ page }) => {
    await openWithServices(page)
    await scrollDown(page)
    await expect(bookLink(page)).toBeVisible()
    const book = (await bookLink(page).boundingBox())!
    expect(book.height).toBeGreaterThanOrEqual(40)

    for (const name of [/^Servicios \(\d+\)$/, /^Profesional$/]) {
      const tab = (await sectionNav(page).getByRole('link', { name }).boundingBox())!
      const overlaps =
        book.x < tab.x + tab.width &&
        tab.x < book.x + book.width &&
        book.y < tab.y + tab.height &&
        tab.y < book.y + book.height
      expect(overlaps, `solapa con ${name}`).toBe(false)
    }
  })
})

test.describe('Perfil público — Agendar en la navegación (móvil)', () => {
  test.describe.configure({ timeout: 120_000 })
  test.skip(({ viewport }) => (viewport?.width ?? 0) >= 1024, 'Solo por debajo de 1024 px')

  test('no se muestra en la nav y no hay desborde horizontal', async ({ page }) => {
    await openWithServices(page)
    await scrollDown(page)
    await expect(sectionNav(page)).toBeVisible()
    await expect(bookLink(page)).toBeHidden()
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(extra).toBeLessThanOrEqual(0)
  })
})
