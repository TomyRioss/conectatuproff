import { test, expect } from '@playwright/test'

// Ubicación y rating de ProfCard en una sola fila; CABA abreviado.

test('ProfCard: ubicación en una sola línea, rating alineado y sin choque', async ({ page }) => {
  await page.goto('/')
  await page.locator('#servicios').getByTestId('prof-card-zone').first().waitFor({ timeout: 20_000 }).catch(() => {})

  const zones = page.locator('#servicios').getByTestId('prof-card-zone')
  test.skip((await zones.count()) === 0, 'Sin ProfCards en home')
  const total = await zones.count()

  for (let k = 0; k < total; k++) {
    const zone = zones.nth(k)
    if (!(await zone.isVisible())) continue
    await zone.scrollIntoViewIfNeeded()
    const text = (await zone.textContent()) ?? ''
    expect(text).not.toMatch(/Ciudad Aut[oó]noma de Buenos Aires/i)

    const lineHeight = await zone.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight) || el.getBoundingClientRect().height)
    const z = (await zone.boundingBox())!
    // Una sola línea: alto <= 1.5 líneas.
    expect(z.height).toBeLessThanOrEqual(lineHeight * 1.5)

    const pin = zone.locator('xpath=..').locator('svg').first()
    const p = (await pin.boundingBox())!
    expect(Math.abs(p.y + p.height / 2 - (z.y + z.height / 2))).toBeLessThan(4)

    // Rating: misma fila, a la derecha, sin solaparse con la ubicación.
    const rating = zone.locator('xpath=ancestor::div[2]/div[2]')
    const r = (await rating.boundingBox())!
    expect(r.x).toBeGreaterThanOrEqual(z.x + z.width - 1)
    expect(Math.abs(r.y + r.height / 2 - (z.y + z.height / 2))).toBeLessThan(6)
  }
})
