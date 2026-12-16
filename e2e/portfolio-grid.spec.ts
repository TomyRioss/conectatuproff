import { test, expect, type Page, type Locator } from '@playwright/test'

// Galería "Trabajos realizados" (components/profesionales/PortfolioGallery.tsx).
// Regla: nada de escrituras en DB. La cantidad de publicaciones se ajusta interceptando el HTML
// del documento (payload RSC) antes de hidratar; se reescribe el array `items` de la galería.

// Chrome trata el documento servido por route.fulfill como origen público y bloquea el WebSocket HMR
// de `next dev` hacia localhost; sin HMR no hay hidratación. Se desactivan esos checks solo en este spec.
test.use({
  launchOptions: {
    args: ['--disable-features=LocalNetworkAccessChecks,LocalNetworkAccessChecksWebSockets,PrivateNetworkAccessForWebSockets'],
  },
})

const SLUG_CACHE: { value?: string | null } = {}

/** Primer profesional público que tenga galería de portfolio. */
async function discoverSlugWithPortfolio(page: Page): Promise<string | null> {
  if (SLUG_CACHE.value !== undefined) return SLUG_CACHE.value
  const list = await (await page.request.get('/explore/profesionales', { timeout: 60_000 })).text()
  const slugs = [...new Set([...list.matchAll(/href="\/perfil\/profesional\/([^"/]+)"/g)].map((m) => m[1]))]
  for (const slug of slugs.slice(0, 8)) {
    const res = await page.request.get(`/perfil/profesional/${slug}`, { timeout: 60_000 }).catch(() => null)
    if (!res?.ok()) continue
    if ((await res.text()).includes('id="portfolio-heading"')) {
      SLUG_CACHE.value = slug
      return slug
    }
  }
  SLUG_CACHE.value = null
  return null
}

/** Devuelve el índice (exclusivo) del cierre del array JSON que abre en `start` (`[`). */
function matchArrayEnd(text: string, start: number): number {
  let depth = 0
  let inString = false
  for (let i = start; i < text.length; i++) {
    const c = text[i]
    if (inString) {
      if (c === '\\') i++
      else if (c === '"') inString = false
      continue
    }
    if (c === '"') inString = true
    else if (c === '[') depth++
    else if (c === ']' && --depth === 0) return i + 1
  }
  return -1
}

/** Reescribe el payload RSC del documento para que `items` tenga exactamente `count` elementos. */
function rewriteItems(html: string, count: number): string {
  return html.replace(
    /(<script>self\.__next_f\.push\(\[1,)("(?:[^"\\]|\\.)*")(\]\)<\/script>)/g,
    (whole, pre: string, literal: string, post: string) => {
      const decoded: string = JSON.parse(literal)
      const marker = '"items":[{"id"'
      const at = decoded.indexOf(marker)
      if (at === -1) return whole
      const arrStart = at + '"items":'.length
      const arrEnd = matchArrayEnd(decoded, arrStart)
      if (arrEnd === -1) return whole
      const items: Record<string, unknown>[] = JSON.parse(decoded.slice(arrStart, arrEnd))
      const out = Array.from({ length: count }, (_, i) => {
        const base = items[i % items.length]
        return i < items.length
          ? base
          : { ...base, id: `${String(base.id)}-dup${i}`, title: `${String(base.title ?? 'Publicación')} (${i + 1})` }
      })
      const next = decoded.slice(0, arrStart) + JSON.stringify(out) + decoded.slice(arrEnd)
      return `${pre}${JSON.stringify(next)}${post}`
    },
  )
}

async function openProfileWithItems(page: Page, count: number) {
  const slug = await discoverSlugWithPortfolio(page)
  test.skip(!slug, 'Ningún profesional con portfolio cargado')
  await page.route(`**/perfil/profesional/${slug}`, async (route) => {
    if (route.request().resourceType() !== 'document') return route.continue()
    const response = await route.fetch()
    await route.fulfill({ response, body: rewriteItems(await response.text(), count) })
  })
  await page.goto(`/perfil/profesional/${slug}`, { waitUntil: 'domcontentloaded' })
  await expect(page.locator('#portfolio-heading')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Ver detalles: / })).toHaveCount(count)
}

// El dev server compila rutas on-demand: dar margen.
test.setTimeout(120_000)

const isDesktop = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1280

/** Valores únicos (redondeados) de una coordenada de las cards. */
async function distinct(cards: Locator, axis: 'x' | 'y') {
  const values = await cards.evaluateAll((els, a) => els.map((e) => Math.round(e.getBoundingClientRect()[a as 'x' | 'y'])), axis)
  return new Set(values).size
}

async function docOverflows(page: Page) {
  return page.evaluate(() => document.scrollingElement!.scrollWidth > window.innerWidth + 1)
}

test.describe('Portfolio — grid 3x2 (hasta 6 publicaciones)', () => {
  for (const count of [3, 6]) {
    test(`${count} publicaciones: grid sin scroll horizontal`, async ({ page }) => {
      await openProfileWithItems(page, count)
      const grid = page.getByTestId('portfolio-grid')
      await expect(grid).toBeVisible()
      await expect(page.getByTestId('portfolio-scroll')).toHaveCount(0)
      const noScroll = await grid.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)
      expect(noScroll).toBe(true)
      expect(await docOverflows(page)).toBe(false)

      const cards = grid.getByRole('button', { name: /^Ver detalles: / })
      if (isDesktop(page)) {
        expect(await distinct(cards, 'x')).toBe(3)
        expect(await distinct(cards, 'y')).toBe(count === 6 ? 2 : 1)
      } else {
        expect(await distinct(cards, 'x')).toBe(1) // mobile: 1 columna apilada
      }
    })
  }
})

test.describe('Portfolio — scroll horizontal (más de 6 publicaciones)', () => {
  for (const count of [7, 13]) {
    test(`${count} publicaciones: ${Math.ceil(count / 6)} páginas con scroll horizontal`, async ({ page }) => {
      await openProfileWithItems(page, count)
      const scroller = page.getByTestId('portfolio-scroll')
      await expect(scroller).toBeVisible()
      await expect(page.getByTestId('portfolio-grid')).toHaveCount(0)
      await expect(page.getByTestId('portfolio-page')).toHaveCount(Math.ceil(count / 6))

      const dims = await scroller.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }))
      expect(dims.sw).toBeGreaterThan(dims.cw + 1)
      expect(await docOverflows(page)).toBe(false) // el scroll queda dentro del contenedor

      const cards = scroller.getByRole('button', { name: /^Ver detalles: / })
      const inView = async (card: Locator) =>
        card.evaluate((el) => {
          const box = el.getBoundingClientRect()
          const parent = el.closest('[data-testid="portfolio-scroll"]')!.getBoundingClientRect()
          return box.left >= parent.left - 1 && box.right <= parent.right + 1
        })

      if (isDesktop(page)) {
        // página 1 = 3 columnas x 2 filas; la 7ª card está en la página 2 (fuera de vista)
        const first = scroller.getByTestId('portfolio-page').first().getByRole('button', { name: /^Ver detalles: / })
        await expect(first).toHaveCount(6)
        expect(await distinct(first, 'x')).toBe(3)
        expect(await distinct(first, 'y')).toBe(2)
        expect(await inView(cards.nth(6))).toBe(false)
        await scroller.evaluate((el) => el.scrollTo({ left: el.clientWidth, behavior: 'instant' }))
        await expect.poll(() => inView(cards.nth(6))).toBe(true)
        await expect.poll(() => inView(cards.nth(0))).toBe(false)
      } else {
        // mobile: carrusel de cards, una por vista con la siguiente asomando
        const width = await cards.first().evaluate((el) => el.getBoundingClientRect().width)
        expect(width / dims.cw).toBeGreaterThan(0.75)
        expect(width / dims.cw).toBeLessThan(0.95)
        expect(await inView(cards.nth(1))).toBe(false)
        await scroller.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }))
        await expect.poll(() => inView(cards.last())).toBe(true)
      }
    })
  }
})

test.describe('Portfolio — formato post (no es un servicio)', () => {
  test('cada publicación muestra "Trabajo realizado", imagen cuadrada y sin botón de compra', async ({ page }) => {
    await openProfileWithItems(page, 3)
    const grid = page.getByTestId('portfolio-grid')
    const posts = grid.locator('article')
    await expect(posts).toHaveCount(3)
    for (let i = 0; i < 3; i++) {
      const post = posts.nth(i)
      await expect(post.getByText('Trabajo realizado', { exact: true })).toBeVisible()
      const box = await post.getByRole('button', { name: /^Ver detalles: / }).boundingBox()
      expect(Math.abs(box!.width - box!.height)).toBeLessThan(2) // 1:1
      await expect(post.getByRole('button', { name: /contratar|reservar|agendar|comprar/i })).toHaveCount(0)
    }
    await expect(page.getByText('No se contratan desde acá').first()).toBeVisible()
  })

  test('el detalle se abre como un post y aclara que no se contrata', async ({ page }) => {
    await openProfileWithItems(page, 3)
    const dialog = page.getByRole('dialog')
    // reintenta el click hasta que la página hidrate
    await expect(async () => {
      await page.getByRole('button', { name: /^Ver detalles: / }).first().click()
      await expect(dialog).toBeVisible({ timeout: 2000 })
    }).toPass({ timeout: 30_000 })
    await expect(dialog.getByText('Trabajo realizado', { exact: true })).toBeVisible()
    await expect(dialog.getByText('no se contrata desde acá')).toBeVisible()
  })
})
