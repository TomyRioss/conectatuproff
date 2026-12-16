import { test, expect, type Locator, type Page } from '@playwright/test'

// Buscador por rubro (RubroSelect). Solo lectura. Datos tomados de GET /api/categorias (sin nombres fijos).
// El diálogo de IA se prueba con POST /api/search/ai simulado (route interception).

const urlExpect = expect.configure({ timeout: 45_000 })
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

type Sub = { id: string; name: string; slug: string }
type Cat = { id: string; name: string; slug: string; subcategories: Sub[] }

function isDesktop(page: Page) {
  return (page.viewportSize()?.width ?? 0) >= 1024
}

async function getCats(page: Page): Promise<Cat[]> {
  const res = await page.request.get('/api/categorias')
  expect(res.status()).toBe(200)
  const cats = (await res.json()) as Cat[]
  test.skip(cats.length === 0, 'Sin categorías en la base')
  return cats
}

/** Trigger del rubro dentro de `scope` (navbar, hero o main). */
const trigger = (scope: Locator | Page) => scope.getByRole('combobox', { name: 'Rubro de servicios' })

async function open(scope: Locator | Page, page: Page) {
  const t = trigger(scope).first()
  await expect(t).toBeVisible()
  await t.click()
  const search = page.getByRole('dialog').last().or(page.locator('[data-radix-popper-content-wrapper]').last())
  return { t, search }
}

async function pick(page: Page, scope: Locator | Page, label: string | RegExp) {
  await open(scope, page)
  await page.locator('[role="option"][data-slug]').filter({ hasText: label }).first().click()
}

/** Contexto del navbar: desktop = barra inline; mobile = dentro del menú si hace falta. */
async function navScope(page: Page): Promise<Locator> {
  const nav = page.locator('nav').first()
  if (isDesktop(page)) return nav
  if ((await trigger(nav).count()) && (await trigger(nav).first().isVisible())) return nav
  const burger = page.getByRole('button', { name: /menú|menu/i }).first()
  if (await burger.count()) await burger.click()
  return page.locator('body')
}

const titulo = (page: Page) => page.getByTestId('buscar-titulo')

test.describe('Buscador por rubro', () => {
  test.describe.configure({ timeout: 120_000 })

  test('hero: sin selección muestra "¿Qué servicio buscás?" y no hay input de texto libre', async ({ page }) => {
    await page.goto('/')
    const hero = page.locator('main').first()
    const t = trigger(hero).first()
    await expect(t).toBeVisible()
    await expect(t).toContainText('¿Qué servicio buscás?')
    await expect(hero.getByPlaceholder('¿Qué servicio buscás?')).toHaveCount(0)
  })

  test('hero: elegir un rubro muestra "Servicios de {rubro}" y buscar navega con categoria', async ({ page }) => {
    const cats = await getCats(page)
    const c = cats[0]
    await page.goto('/')
    const hero = page.locator('main').first()
    await pick(page, hero, new RegExp(`^${c.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`))
    await expect(trigger(hero).first()).toContainText(`Servicios de ${c.name}`)
    await hero.getByRole('button', { name: /^Buscar$/ }).first().click()
    await urlExpect(page).toHaveURL(new RegExp(`/buscar\\?.*categoria=${encodeURIComponent(c.slug)}`))
    await urlExpect(titulo(page)).toContainText(`Servicios de ${c.name}`)
    await expect(page.getByText('Application error')).toHaveCount(0)
  })

  test('navbar: elegir un rubro navega a /buscar?categoria=<slug> con título correcto', async ({ page }) => {
    test.skip(!isDesktop(page), 'Anónimo en móvil: el navbar no tiene selector (solo "Busca ahora")')
    const cats = await getCats(page)
    const c = cats[0]
    await page.goto('/buscar')
    const scope = await navScope(page)
    await pick(page, scope, new RegExp(`^${c.name}$`))
    await scope.getByRole('button', { name: 'Buscar', exact: true }).first().click()
    await urlExpect(page).toHaveURL(new RegExp(`categoria=${encodeURIComponent(c.slug)}`))
    await urlExpect(titulo(page)).toContainText(`Servicios de ${c.name}`)
  })

  test('subcategoría: ?categoria=<slug de subcategoría> titula con su nombre', async ({ page }) => {
    const cats = await getCats(page)
    const withSub = cats.find((c) => c.subcategories.length > 0)
    test.skip(!withSub, 'Ninguna categoría con subcategorías')
    const s = withSub!.subcategories[0]
    await page.goto(`/buscar?categoria=${encodeURIComponent(s.slug)}`)
    await urlExpect(titulo(page)).toContainText(`Servicios de ${s.name}`)
    await expect(page.getByText('Application error')).toHaveCount(0)
  })

  test('subcategoría: se puede elegir desde el selector (si se lista)', async ({ page }) => {
    const cats = await getCats(page)
    const withSub = cats.find((c) => c.subcategories.length > 0)
    test.skip(!withSub, 'Ninguna categoría con subcategorías')
    const s = withSub!.subcategories[0]
    await page.goto('/buscar')
    const main = page.getByRole('main')
    await open(main, page)
    const opt = page.locator(`[role="option"][data-slug="${s.slug}"]`)
    test.skip((await opt.count()) === 0, 'El selector no lista subcategorías')
    await opt.first().click()
    await urlExpect(page).toHaveURL(new RegExp(`categoria=${encodeURIComponent(s.slug)}`))
    await urlExpect(titulo(page)).toContainText(`Servicios de ${s.name}`)
  })

  test('opciones: role=option con data-slug y filtrado sin distinguir acentos', async ({ page }) => {
    const cats = await getCats(page)
    await page.goto('/buscar')
    const main = page.getByRole('main')
    await open(main, page)
    const opts = page.locator('[role="option"][data-slug]')
    await expect(opts.first()).toBeVisible()
    await expect(page.locator(`[role="option"][data-slug="${cats[0].slug}"]`)).toHaveCount(1)
    // Filtro: nombre de la primera categoría sin acentos y en mayúsculas.
    const field = page.getByRole('combobox', { name: 'Filtrar rubros' })
    await field.fill(norm(cats[0].name).toUpperCase())
    await expect(page.locator(`[role="option"][data-slug="${cats[0].slug}"]`)).toHaveCount(1)
  })

  test('texto inexistente solo filtra: sin opciones y no permite buscar texto libre', async ({ page }) => {
    await getCats(page)
    await page.goto('/buscar')
    const main = page.getByRole('main')
    await open(main, page)
    const field = page.getByRole('combobox', { name: 'Filtrar rubros' })
    await field.fill('zzzxqwy')
    await expect(page.locator('[role="option"][data-slug]')).toHaveCount(0)
    const before = page.url()
    await field.press('Enter')
    await page.waitForTimeout(800)
    expect(page.url()).toBe(before)
    expect(page.url()).not.toContain('zzzxqwy')
  })

  test('regresión: filtrar "sub" solo deja rubros cuyo nombre o categoría lo contienen', async ({ page }) => {
    const cats = await getCats(page)
    await page.goto('/buscar')
    await open(page.getByRole('main'), page)
    await page.getByRole('combobox', { name: 'Filtrar rubros' }).fill('sub')
    await page.waitForTimeout(500)
    const names = new Map<string, string[]>()
    for (const c of cats) {
      names.set(c.slug, [c.name])
      for (const s of c.subcategories) names.set(s.slug, [s.name, c.name])
    }
    const slugs = await page.locator('[role="option"][data-slug]').evaluateAll((els) =>
      els.map((e) => e.getAttribute('data-slug') ?? '').filter(Boolean),
    )
    for (const slug of slugs) {
      const ok = (names.get(slug) ?? []).some((n) => norm(n).includes('sub'))
      expect(ok, `la opción "${slug}" no contiene "sub" ni en su nombre ni en su categoría`).toBe(true)
    }
  })

  test('regresión: /buscar?servicio=plomero muestra "Limpiar filtros"', async ({ page }) => {
    await page.goto('/buscar?servicio=plomero')
    await urlExpect(page.getByRole('button', { name: 'Limpiar filtros' })).toBeVisible()
  })

  test('limpiar: "Todos los servicios" quita la categoría', async ({ page }) => {
    const cats = await getCats(page)
    await page.goto(`/buscar?categoria=${encodeURIComponent(cats[0].slug)}`)
    const main = page.getByRole('main')
    await expect(trigger(main).first()).toContainText(`Servicios de ${cats[0].name}`)
    await open(main, page)
    await page.getByRole('option', { name: 'Todos los servicios' }).click()
    await urlExpect(page).not.toHaveURL(/categoria=/)
    await expect(trigger(main).first()).toContainText('¿Qué servicio buscás?')
  })

  test('filtro de /buscar: refleja rubro de la URL, ubicación conserva el rubro', async ({ page }) => {
    const cats = await getCats(page)
    const c = cats[cats.length - 1]
    await page.goto(`/buscar?categoria=${encodeURIComponent(c.slug)}`)
    await expect(trigger(page.getByRole('main')).first()).toContainText(`Servicios de ${c.name}`)
    await urlExpect(titulo(page)).toContainText(`Servicios de ${c.name}`)
  })

  test('?servicio=texto sigue funcionando por URL', async ({ page }) => {
    const res = await page.goto('/buscar?servicio=masajes')
    expect(res?.status()).toBe(200)
    await urlExpect(titulo(page)).toBeVisible()
    await expect(page.getByText('Application error')).toHaveCount(0)
  })

  test('sin overflow horizontal en home y /buscar', async ({ page }) => {
    for (const url of ['/', '/buscar']) {
      await page.goto(url)
      await expect(trigger(page.locator('body')).first()).toBeVisible()
      const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(o).toBeLessThanOrEqual(1)
    }
  })

  test('móvil 375px: el selector abre y las opciones caben en el viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 846 })
    await getCats(page)
    await page.goto('/')
    const hero = page.locator('main').first()
    await open(hero, page)
    const first = page.getByRole('option').first()
    await expect(first).toBeVisible()
    const box = (await first.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(375)
  })
})

test.describe('Buscar con IA (respuesta simulada)', () => {
  test.describe.configure({ timeout: 120_000 })

  async function mockAI(page: Page, body: Record<string, unknown>) {
    await page.route('**/api/search/ai', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }),
    )
  }

  async function askNavbar(page: Page) {
    await page.goto('/')
    await page.getByRole('button', { name: 'Buscar con IA' }).first().click()
    const dialog = page.getByRole('dialog')
    await dialog.getByPlaceholder(/Necesito un masajista en Palermo/).fill('necesito ayuda con algo')
    await dialog.getByRole('button', { name: 'Completar búsqueda' }).click()
  }

  test('navbar: con categoriaSlug navega con categoria', async ({ page }) => {
    test.skip(!isDesktop(page), 'Botón IA del navbar solo en desktop')
    const cats = await getCats(page)
    await mockAI(page, { keywords: ['texto'], categoriaSlug: cats[0].slug, zona: null, precioMin: null, precioMax: null })
    await askNavbar(page)
    await urlExpect(page).toHaveURL(new RegExp(`categoria=${encodeURIComponent(cats[0].slug)}`))
    await urlExpect(titulo(page)).toContainText(`Servicios de ${cats[0].name}`)
  })

  test('navbar: con categoriaSlug de subcategoría navega con categoria', async ({ page }) => {
    test.skip(!isDesktop(page), 'Botón IA del navbar solo en desktop')
    const cats = await getCats(page)
    const withSub = cats.find((c) => c.subcategories.length > 0)
    test.skip(!withSub, 'Ninguna categoría con subcategorías')
    const s = withSub!.subcategories[0]
    await mockAI(page, { keywords: ['texto'], categoriaSlug: s.slug, zona: null, precioMin: null, precioMax: null })
    await askNavbar(page)
    await urlExpect(page).toHaveURL(new RegExp(`categoria=${encodeURIComponent(s.slug)}`))
    await urlExpect(titulo(page)).toContainText(`Servicios de ${s.name}`)
  })

  test('navbar: sin categoriaSlug navega con servicio', async ({ page }) => {
    test.skip(!isDesktop(page), 'Botón IA del navbar solo en desktop')
    await mockAI(page, { keywords: ['zzzxqwy'], categoriaSlug: null, zona: null, precioMin: null, precioMax: null })
    await askNavbar(page)
    await urlExpect(page).toHaveURL(/servicio=zzzxqwy/)
    await expect(page).not.toHaveURL(/categoria=/)
  })
})
