import { test, expect, type Page } from '@playwright/test'

// Tarjeta de contacto del perfil público según haya o no servicios activos.
// Regla: solo lectura, sin login y sin escrituras en DB.

const PROFILE = '/perfil/profesional'
type Found = { withServices: string | null; withoutServices: string | null }
let cache: Found | null = null

/** Clasifica los perfiles públicos por el contador de la nav "Servicios (N)". */
async function discover(page: Page): Promise<Found> {
  if (cache) return cache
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

  const found: Found = { withServices: null, withoutServices: null }
  for (const slug of slugs) {
    const count = (await getOk(`${PROFILE}/${slug}`)).match(/Servicios \((\d+)\)/)?.[1]
    expect(count, `contador de servicios de ${slug}`).toBeDefined()
    found[count === '0' ? 'withoutServices' : 'withServices'] ??= slug
    if (found.withServices && found.withoutServices) break
  }
  return (cache = found)
}

/** Bloque superior del perfil: identidad y tarjeta de contacto (sin la sección Servicios). */
const top = (page: Page) => page.locator('main > div').first()

async function openWithoutServices(page: Page) {
  const { withoutServices: slug } = await discover(page)
  test.skip(!slug, 'No hay ningún perfil público con "Servicios (0)"')
  await page.goto(`${PROFILE}/${slug}`)
  await expect(page.getByRole('link', { name: 'Servicios (0)' })).toBeVisible()
}

test.describe('Perfil público — tarjeta de contacto', () => {
  test.describe.configure({ timeout: 180_000 })

  test('sin servicios: no hay ningún enlace a agendar', async ({ page }) => {
    await openWithoutServices(page)
    const message = top(page).getByRole('link', { name: 'Enviar mensaje' })
    await expect(message).toBeVisible()
    await expect(message).toHaveAttribute('href', '#mensajes')
    await expect(page.locator('a[href*="/agendar"]')).toHaveCount(0)
  })

  test('sin servicios: "Enviar mensaje" de la tarjeta lleva al chat', async ({ page }) => {
    await openWithoutServices(page)
    await top(page).getByRole('link', { name: 'Enviar mensaje' }).click()
    await expect(page).toHaveURL(/#mensajes$/)
    await expect(page.locator('#mensajes')).toBeInViewport()
  })

  test('con servicios: "Agendá tu cita" lleva a la reserva', async ({ page }) => {
    const { withServices: slug } = await discover(page)
    test.skip(!slug, 'No hay ningún perfil público con servicios activos')
    await page.goto(`${PROFILE}/${slug}`)
    const book = top(page).getByRole('link', { name: 'Agendá tu cita' })
    await expect(book).toBeVisible()
    await expect(book).toHaveAttribute('href', `${PROFILE}/${slug}/agendar`)
  })
})
