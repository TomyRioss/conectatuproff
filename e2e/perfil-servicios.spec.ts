import { test, expect, type Page } from '@playwright/test'

// Perfil público: bloque "Servicios" (qué se reserva) separado de "Profesional" (quién es).
// Regla: solo lectura, sin escrituras en DB.

const PROFILE = '/perfil/profesional'
const cache: { withServices?: string | null; withoutServices?: string | null } = {}

/** Clasifica los perfiles públicos según tengan o no servicios activos. */
async function discover(page: Page) {
  if (cache.withServices !== undefined) return cache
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
  const found: { withServices: string | null; withoutServices: string | null } = {
    withServices: null,
    withoutServices: null,
  }
  expect(slugs.length, 'profesionales en el listado').toBeGreaterThan(0)
  for (const slug of slugs.slice(0, 12)) {
    const key = (await getOk(`${PROFILE}/${slug}`)).includes(`href="/${slug}/servicios/`) ? 'withServices' : 'withoutServices'
    found[key] ??= slug
    if (found.withServices && found.withoutServices) break
  }
  return Object.assign(cache, found)
}

async function openWithServices(page: Page) {
  const { withServices: slug } = await discover(page)
  test.skip(!slug, 'Ningún profesional con servicios activos')
  await page.goto(`${PROFILE}/${slug}`)
  return slug!
}

const sectionNav = (page: Page) => page.getByRole('navigation', { name: 'Secciones del perfil' })

/** El elemento queda dentro del viewport y por debajo de las barras fijas. */
async function expectBelowBars(page: Page, selector: string) {
  await expect(async () => {
    const bar = (await sectionNav(page).boundingBox())!
    const target = (await page.locator(selector).boundingBox())!
    expect(target.y).toBeGreaterThanOrEqual(bar.y + bar.height)
    expect(target.y + target.height).toBeLessThanOrEqual(page.viewportSize()!.height)
  }).toPass({ timeout: 10_000 })
}

async function expectNoOverflow(page: Page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(extra).toBeLessThanOrEqual(0)
}

test.describe('Perfil público — Servicios y Profesional', () => {
  test.describe.configure({ timeout: 120_000 })

  test('orden: identidad, navegación, servicios, profesional', async ({ page }) => {
    await openWithServices(page)
    const tops: number[] = []
    for (const locator of [
      page.getByRole('heading', { level: 1 }),
      page.getByRole('link', { name: /Agendá tu cita/ }),
      sectionNav(page),
      page.getByRole('heading', { level: 2, name: 'Servicios', exact: true }),
      page.locator('#profesional-heading'),
      page.getByRole('heading', { name: 'Opiniones de clientes' }),
    ]) {
      await expect(locator).toBeVisible()
      tops.push((await locator.boundingBox())!.y)
    }
    expect(tops).toEqual([...tops].sort((a, b) => a - b))
    await expect(page.locator('#profesional-heading')).toHaveText(/^Sobre \S+/)
  })

  test('la navegación lleva a cada sección y marca la actual', async ({ page }) => {
    await openWithServices(page)
    const services = sectionNav(page).getByRole('link', { name: /^Servicios \(\d+\)$/ })
    const professional = sectionNav(page).getByRole('link', { name: 'Profesional', exact: true })
    for (const link of [services, professional]) {
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
    await expect(services).toHaveAttribute('aria-current', 'location')

    await professional.click()
    await expect(page).toHaveURL(/#profesional$/)
    await expect(professional).toHaveAttribute('aria-current', 'location')
    await expect(services).not.toHaveAttribute('aria-current')
    await expectBelowBars(page, '#profesional-heading')

    await services.click()
    await expect(page).toHaveURL(/#servicios$/)
    await expect(services).toHaveAttribute('aria-current', 'location')
    await expect(professional).not.toHaveAttribute('aria-current')
    await expectBelowBars(page, '#servicios-heading')

    // La barra queda pegada justo debajo del navbar del sitio.
    const site = (await page.locator('nav').first().boundingBox())!
    const bar = (await sectionNav(page).boundingBox())!
    expect(Math.abs(bar.y - (site.y + site.height))).toBeLessThanOrEqual(2)
  })

  test('el contador coincide y cada servicio enlaza a detalle y a reserva', async ({ page }) => {
    const slug = await openWithServices(page)
    const block = page.locator('#servicios')
    const count = await block.getByTestId('service-card-title-row').count()
    await expect(sectionNav(page).getByRole('link', { name: `Servicios (${count})` })).toBeVisible()

    const detail = block.getByRole('link', { name: 'Ver detalle' })
    const book = block.getByRole('link', { name: 'Agendar', exact: true })
    await expect(detail).toHaveCount(count)
    await expect(book).toHaveCount(count)
    for (let i = 0; i < count; i++) {
      const href = (await detail.nth(i).getAttribute('href'))!
      expect(href).toMatch(new RegExp(`^/${slug}/servicios/[^/]+$`))
      await expect(book.nth(i)).toHaveAttribute('href', `${PROFILE}/${slug}/agendar?service=${href.split('/').pop()}`)
    }

    await detail.first().click()
    await expect(page).toHaveURL(new RegExp(`/${slug}/servicios/`), { timeout: 60_000 })
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('sin servicios: la sección sigue visible y lleva al chat', async ({ page }) => {
    const { withoutServices: slug } = await discover(page)
    test.skip(!slug, 'Todos los profesionales públicos tienen servicios')
    await page.goto(`${PROFILE}/${slug}`)
    await expect(sectionNav(page).getByRole('link', { name: 'Servicios (0)' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Servicios', exact: true })).toBeVisible()
    await expect(page.locator('#servicios').getByText(/todavía no publicó servicios/)).toBeVisible()
    await page.locator('#servicios').getByRole('link', { name: 'Enviar mensaje' }).click()
    await expectBelowBars(page, '#mensajes input')
    await expectNoOverflow(page)
  })

  test('sin overflow horizontal de página', async ({ page }) => {
    await openWithServices(page)
    await expectNoOverflow(page)
    await sectionNav(page).getByRole('link', { name: 'Profesional', exact: true }).click()
    await expectNoOverflow(page)
  })
})
