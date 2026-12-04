import { test, expect } from '@playwright/test'

// Corazón de favorito dentro del contenido de la card (misma fila que el título).
// Sin escrituras en DB: /api/favoritos se intercepta.

for (const path of ['/buscar', '/explore']) {
  test(`ServiceCard favorito en fila del título (${path})`, async ({ page }) => {
    const calls: string[] = []
    await page.route('**/api/favoritos/servicio/*', async (route) => {
      calls.push(route.request().method())
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
    })
    await page.goto(path)
    await page.waitForLoadState('networkidle')

    const row = page.getByTestId('service-card-title-row').first()
    test.skip((await row.count()) === 0, 'Sin servicios en la lista')
    await row.scrollIntoViewIfNeeded()

    const card = row.locator('xpath=ancestor::div[contains(@class,"overflow-hidden")][1]')
    const content = row.locator('xpath=..')
    const heart = row.getByRole('button', { name: 'Agregar a favoritos' })
    const title = row.locator('a').first()
    await expect(heart).toBeVisible()

    const [h, t, c, cardBox] = await Promise.all([
      heart.boundingBox(),
      title.boundingBox(),
      content.boundingBox(),
      card.boundingBox(),
    ])
    // Dentro del área de contenido (padding box), no sobre la imagen.
    expect(h!.y).toBeGreaterThanOrEqual(c!.y - 8)
    expect(h!.x + h!.width).toBeLessThanOrEqual(c!.x + c!.width + 8)
    // A la derecha del título y sin solaparse.
    expect(h!.x).toBeGreaterThanOrEqual(t!.x + t!.width - 1)
    // Misma fila: arranca cerca del tope del título.
    expect(Math.abs(h!.y - t!.y)).toBeLessThan(16)
    // Debajo de la imagen (la card tiene imagen de 160px arriba).
    expect(h!.y).toBeGreaterThan(cardBox!.y + 150)

    // Click no navega y alterna favorito.
    const url = page.url()
    // Reintenta el click hasta que React hidrate (dev server compila on-demand).
    await expect(async () => {
      await heart.click()
      await expect(row.getByRole('button', { name: 'Quitar de favoritos' })).toBeVisible({ timeout: 2000 })
    }).toPass({ timeout: 20_000 })
    expect(page.url()).toBe(url)
    await row.getByRole('button', { name: 'Quitar de favoritos' }).click()
    await expect(row.getByRole('button', { name: 'Agregar a favoritos' })).toBeVisible()
    expect(calls.slice(-2)).toEqual(['POST', 'DELETE'])
  })
}
