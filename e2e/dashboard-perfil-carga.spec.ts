import { test, expect, type Page } from '@playwright/test'

// Dashboard del profesional: la página debe llegar al evento `load` (spinner de la pestaña)
// y no dejar requests propias colgadas. Solo lectura: no se escribe en DB.
// Env: E2E_PRO_EMAIL / E2E_PRO_PASSWORD / E2E_PRO_USERNAME (cuenta PROFESIONAL verificada).

const EMAIL = process.env.E2E_PRO_EMAIL
const PASSWORD = process.env.E2E_PRO_PASSWORD
const USERNAME = process.env.E2E_PRO_USERNAME
const LOAD_BUDGET_MS = 15_000
const SETTLE_MS = 10_000

test.skip(!EMAIL || !PASSWORD || !USERNAME, 'Faltan E2E_PRO_EMAIL / E2E_PRO_PASSWORD / E2E_PRO_USERNAME')

async function login(page: Page) {
  await page.goto('/profesional/login')
  await page.getByPlaceholder('tu@email.com').fill(EMAIL!)
  await page.getByPlaceholder('Mínimo 8 caracteres').fill(PASSWORD!)
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click()
  await page.waitForURL((u) => !u.pathname.endsWith('/login'), { timeout: 30_000 })
}

const isThirdParty = (url: string) => !new URL(url).host.startsWith('localhost')

test('dashboard perfil: llega a load rápido y sin requests propias colgadas', async ({ page }) => {
  await login(page)
  const pending = new Set<string>()
  page.on('request', (r) => pending.add(r.url()))
  page.on('requestfinished', (r) => pending.delete(r.url()))
  page.on('requestfailed', (r) => pending.delete(r.url()))

  const t0 = Date.now()
  let loadMs: number | null = null
  page.once('load', () => (loadMs = Date.now() - t0))
  await page.goto(`/profesional/dashboard/perfil/${USERNAME}`, { waitUntil: 'commit', timeout: 60_000 })
  await expect.poll(() => loadMs, { timeout: LOAD_BUDGET_MS, message: 'evento load no disparó' }).not.toBeNull()
  expect(loadMs!).toBeLessThan(LOAD_BUDGET_MS)

  await expect(page.locator('#portfolio-heading')).toBeVisible()
  await page.waitForTimeout(SETTLE_MS)
  // Se ignoran HMR/websocket de next dev y terceros (analytics, antivirus).
  const own = [...pending].filter((u) => !isThirdParty(u) && !u.includes('/_next/webpack-hmr') && !u.includes('/__nextjs'))
  expect(own, `requests propias colgadas: ${own.join(', ')}`).toEqual([])
})

test('/api/avatar con key Google responde acotado (< 15s, 200 o 404)', async ({ page }) => {
  await login(page)
  // El proxy corta el upstream colgado con timeout de 5s y devuelve 404 (fallback a iniciales).
  const t0 = Date.now()
  const res = await page.request.get(
    `/api/avatar?key=${encodeURIComponent('https://lh3.googleusercontent.com/a/__inexistente__')}`,
    { timeout: 15_000, maxRedirects: 0 },
  )
  expect(Date.now() - t0).toBeLessThan(15_000)
  expect([200, 404]).toContain(res.status())
})

test('portfolio del dashboard: miniaturas con lazy-loading', async ({ page }) => {
  await login(page)
  await page.route('**/api/profesional/portfolio', async (route) => {
    const res = await route.fetch()
    const items = (await res.json()) as Array<{ id: string; images: Array<{ imageUrl: string }> }>
    test.skip(!items.length || !items[0].images.length || /\.(mp4|webm|mov|quicktime)$/i.test(items[0].images[0].imageUrl), 'Sin publicaciones con imagen')
    const many = Array.from({ length: 12 }, (_, n) => ({
      ...items[0],
      id: `${items[0].id}-${n}`,
      images: items[0].images.map((im) => ({ ...im, imageUrl: `${im.imageUrl}?v=${n}` })),
    }))
    await route.fulfill({ response: res, json: many })
  })
  await page.goto(`/profesional/dashboard/perfil/${USERNAME}`)
  await expect(page.locator('#portfolio-heading')).toBeVisible()
  const thumbs = page.locator('section[aria-labelledby="portfolio-heading"] button[aria-label^="Ver detalles"] img')
  await expect(thumbs).toHaveCount(12)
  for (const img of await thumbs.all()) {
    await expect(img).toHaveAttribute('loading', 'lazy')
  }
})
