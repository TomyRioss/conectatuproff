import { test, expect, type Locator, type Page } from '@playwright/test'
import { AGENDA_FIRST_HOUR, AGENDA_LAST_HOUR, WEEK_EXAMPLES } from '../components/home/pro-week-examples'

// Agenda de ejemplo de la home (#para-profesionales). Solo lectura: sin login ni escrituras.
// Se miden cajas reales: boundingBox ignora el recorte de overflow-hidden, así un bloque cortado se detecta.

const TOLERANCE = 0.5
const HOUR_LABELS = Array.from({ length: 7 }, (_, i) => `${9 + i}:00`)

async function openAgenda(page: Page) {
  await page.goto('/')
  const figure = page.locator('#para-profesionales figure').filter({ hasText: 'Agenda de ejemplo' })
  await figure.scrollIntoViewIfNeeded()
  await expect(figure).toBeVisible()
  return figure
}

/** Columnas de día visibles: las listas cuyos bloques anuncian su hora ("9:00, "). */
function dayColumns(figure: Locator) {
  return figure.locator('ul:visible').filter({ hasText: /\d{1,2}:00,/ })
}

function hourLabels(figure: Locator) {
  return figure.getByText(/^\d{1,2}:00$/).filter({ visible: true })
}

async function box(locator: Locator) {
  const b = await locator.boundingBox()
  expect(b, 'elemento sin caja').not.toBeNull()
  return { ...b!, right: b!.x + b!.width, bottom: b!.y + b!.height }
}

async function expectBlocksInside(figure: Locator) {
  const figureBottom = (await box(figure)).bottom
  const columns = await dayColumns(figure).all()
  expect(columns.length, 'columnas de día visibles').toBeGreaterThan(0)

  let measured = 0
  for (const [i, column] of columns.entries()) {
    const columnBottom = (await box(column)).bottom
    expect(columnBottom, `columna ${i} pasa el borde de la figure`).toBeLessThanOrEqual(figureBottom + TOLERANCE)

    for (const block of await column.locator('li:visible').all()) {
      const { bottom } = await box(block)
      const name = `bloque "${(await block.innerText()).replace(/\s+/g, ' ')}"`
      expect(bottom, `${name} pasa el borde de su columna`).toBeLessThanOrEqual(columnBottom + TOLERANCE)
      expect(bottom, `${name} pasa el borde de la figure`).toBeLessThanOrEqual(figureBottom + TOLERANCE)
      measured++
    }
  }
  expect(measured, 'bloques medidos').toBeGreaterThan(0)
}

/** Alto realmente visible: descuenta el recorte de todos los ancestros con overflow distinto de visible. */
function visibleHeight(locator: Locator) {
  return locator.evaluate((el) => {
    const rect = el.getBoundingClientRect()
    let bottom = rect.bottom
    for (let node = el.parentElement; node; node = node.parentElement) {
      if (getComputedStyle(node).overflowY !== 'visible') bottom = Math.min(bottom, node.getBoundingClientRect().bottom)
    }
    return bottom - rect.top
  })
}

test.describe('Home — Agenda de ejemplo para profesionales', () => {
  test('es una tarjeta cerrada con 7 horas enteras', async ({ page }) => {
    const figure = await openAgenda(page)
    const style = await figure.evaluate((el) => {
      const s = getComputedStyle(el)
      return {
        borderBottom: parseFloat(s.borderBottomWidth),
        radii: [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map(
          (r) => parseFloat(r),
        ),
      }
    })
    expect(style.borderBottom, 'borde inferior').toBeGreaterThan(0)
    for (const radius of style.radii) expect(radius, `esquinas: ${style.radii.join(', ')}`).toBeGreaterThan(0)

    expect(AGENDA_LAST_HOUR - AGENDA_FIRST_HOUR).toBe(HOUR_LABELS.length)
    await expect(hourLabels(figure)).toHaveText(HOUR_LABELS)
  })

  test('ningún bloque sobrepasa su columna ni la figure', async ({ page }) => {
    await expectBlocksInside(await openAgenda(page))
  })

  test('la última franja horaria mide igual que las demás', async ({ page }) => {
    const figure = await openAgenda(page)
    await expect(hourLabels(figure)).toHaveText(HOUR_LABELS)
    const labels = await hourLabels(figure).all()
    const tops = await Promise.all(labels.map(async (l) => (await box(l)).y))
    const hour = tops[1] - tops[0]
    expect(hour).toBeGreaterThan(0)

    // Columna de horas: cada etiqueta, incluida la última, se ve entera.
    for (const [i, label] of labels.entries()) {
      expect(Math.abs((await visibleHeight(label)) - hour), `franja ${HOUR_LABELS[i]}`).toBeLessThanOrEqual(1)
    }
    // Columnas de día: de las 15:00 al final queda exactamente una hora.
    const columns = await dayColumns(figure).all()
    expect(columns.length).toBeGreaterThan(0)
    for (const [i, column] of columns.entries()) {
      const last = (await box(column)).bottom - tops[tops.length - 1]
      expect(Math.abs(last - hour), `última franja de la columna ${i}: ${last}px vs ${hour}px`).toBeLessThanOrEqual(1)
    }
  })

  test('las barras superiores terminan antes del borde derecho', async ({ page }) => {
    const figure = await openAgenda(page)
    const borderRight = await figure.evaluate((el) => parseFloat(getComputedStyle(el).borderRightWidth))
    const innerRight = (await box(figure)).right - borderRight

    for (const text of ['Tu perfil, gratis para siempre', 'Primer mes Premium, sin costo']) {
      const bar = figure.locator('li').filter({ hasText: text })
      await expect(bar).toBeVisible()
      expect(innerRight - (await box(bar)).right, `margen derecho de "${text}"`).toBeGreaterThan(0)
    }
  })

  test('al elegir Masajista muestra su semana sin desbordes', async ({ page }) => {
    const figure = await openAgenda(page)
    const [trade, wellness] = WEEK_EXAMPLES
    // Jueves se ve en mobile y desktop.
    const thursdayService = (week: typeof trade) => week.days[3].slots.find((s) => s.booking)!.booking!.service

    await figure.getByRole('radio', { name: wellness.label }).check()
    await expect(figure.getByRole('radio', { name: wellness.label })).toBeChecked()
    await expect(figure.getByText(thursdayService(wellness), { exact: true }).filter({ visible: true }).first()).toBeVisible()
    await expect(figure.getByText(thursdayService(trade), { exact: true }).filter({ visible: true })).toHaveCount(0)

    await expectBlocksInside(figure)
  })

  test('la página no tiene desborde horizontal', async ({ page }) => {
    const figure = await openAgenda(page)
    const overflow = () =>
      page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(await overflow()).toBeLessThanOrEqual(0)

    await figure.getByRole('radio', { name: WEEK_EXAMPLES[1].label }).check()
    expect(await overflow()).toBeLessThanOrEqual(0)

    const { x, right } = await box(figure)
    expect(x).toBeGreaterThanOrEqual(0)
    expect(right).toBeLessThanOrEqual(page.viewportSize()!.width + TOLERANCE)
  })
})
