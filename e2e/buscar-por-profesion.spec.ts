import { test, expect } from '@playwright/test'

// "/buscar?servicio=baile" encuentra profesionales por profesión aunque no tengan servicios activos.
// Solo lectura. Depende del dato real "Eliana Cocimano - Profesora de Baile".

test.describe('Búsqueda por profesión', () => {
  test.describe.configure({ timeout: 90_000 })

  for (const term of ['baile', 'Baile', 'bailar']) {
    test(`"${term}" encuentra a Eliana Cocimano`, async ({ page }) => {
      await page.goto(`/buscar?servicio=${term}`)
      await expect(page.getByRole('heading', { name: 'Eliana Cocimano' })).toBeVisible({ timeout: 45_000 })
      await expect(page.getByText('No encontramos profesionales')).toHaveCount(0)
    })
  }

  test('home: el hero elige rubro (no texto) y navega a /buscar?categoria=', async ({ page, request }) => {
    const cats = (await (await request.get('/api/categorias')).json()) as Array<{ name: string; slug: string }>
    test.skip(cats.length === 0, 'Sin categorías')
    await page.goto('/')
    const hero = page.locator('main').first()
    await hero.getByRole('combobox', { name: 'Rubro de servicios' }).first().click()
    await page.getByRole('option', { name: cats[0].name, exact: true }).first().click()
    await hero.getByRole('button', { name: /^Buscar$/ }).first().click()
    await expect(page).toHaveURL(new RegExp(`categoria=${encodeURIComponent(cats[0].slug)}`), { timeout: 45_000 })
    await expect(page.getByTestId('buscar-titulo')).toContainText(`Servicios de ${cats[0].name}`, { timeout: 45_000 })
  })

  test('término sin coincidencias muestra estado vacío', async ({ page }) => {
    await page.goto('/buscar?servicio=zzzxqwy')
    await expect(page.getByText('No encontramos profesionales')).toBeVisible({ timeout: 45_000 })
  })
})
