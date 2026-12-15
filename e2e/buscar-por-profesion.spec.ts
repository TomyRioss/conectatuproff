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

  test('búsqueda desde el home navega y muestra el resultado', async ({ page }) => {
    await page.goto('/')
    await page.getByPlaceholder('¿Qué servicio buscás?').fill('baile')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/servicio=baile/, { timeout: 45_000 })
    await expect(page.getByRole('heading', { name: 'Eliana Cocimano' })).toBeVisible({ timeout: 45_000 })
  })

  test('término sin coincidencias muestra estado vacío', async ({ page }) => {
    await page.goto('/buscar?servicio=zzzxqwy')
    await expect(page.getByText('No encontramos profesionales')).toBeVisible({ timeout: 45_000 })
  })
})
