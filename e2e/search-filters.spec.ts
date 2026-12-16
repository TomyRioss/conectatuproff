import { test, expect, type Locator, type Page } from '@playwright/test'

// "/buscar" > Filtros. Sin escrituras en DB. Desktop (>=1024): todos los filtros inline.
// Mobile: Categoría y Ubicación inline; precio y orden dentro del sheet "Filtros".

// Dev server compila on-demand y la navegación soft re-renderiza en servidor: damos margen a la URL.
const urlExpect = expect.configure({ timeout: 45_000 })

function isDesktop(page: Page) {
  return (page.viewportSize()?.width ?? 0) >= 1024
}

/** Mobile: abre el sheet de Filtros y devuelve el dialog. Desktop: devuelve la página. */
async function filtersScope(page: Page): Promise<Locator | Page> {
  if (isDesktop(page)) return page
  await page.getByRole('button', { name: /^Filtros/ }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: 'Filtros' })).toBeVisible()
  return dialog
}

async function applyIfSheet(page: Page, scope: Locator | Page) {
  if (!isDesktop(page)) await (scope as Locator).getByRole('button', { name: 'Aplicar' }).click()
}

test.describe('Filtros de búsqueda', () => {
  test.describe.configure({ timeout: 90_000 })

  test('layout: controles visibles con mismo alto y sin overflow horizontal', async ({ page }) => {
    await page.goto('/buscar')
    const categoria = page.getByRole('main').getByRole('combobox', { name: 'Rubro de servicios' })
    const ubicacion = page.getByRole('main').getByRole('button', { name: 'Ubicación' })
    await expect(categoria).toBeVisible()
    await expect(ubicacion).toBeVisible()
    const hCat = (await categoria.boundingBox())!.height
    const hUbi = (await ubicacion.boundingBox())!.height
    expect(hCat).toBe(40)
    expect(hUbi).toBe(40)

    if (isDesktop(page)) {
      await expect(page.getByPlaceholder('Precio mín.')).toBeVisible()
      await expect(page.getByPlaceholder('Precio máx.')).toBeVisible()
      await expect(page.locator('select[aria-label="Ordenar por"]:visible')).toBeVisible()
      await expect(page.getByRole('button', { name: /^Filtros/ })).toBeHidden()
    } else {
      await expect(page.getByPlaceholder('Precio mín.')).toBeHidden()
      await expect(page.getByRole('button', { name: /^Filtros/ })).toBeVisible()
    }
    const overflow = await page.evaluate(() => document.scrollingElement!.scrollWidth > window.innerWidth)
    expect(overflow).toBe(false)
  })

  test('categoría: actualiza la URL', async ({ page }) => {
    await page.goto('/buscar')
    const trigger = page.getByRole('main').getByRole('combobox', { name: 'Rubro de servicios' })
    await trigger.click()
    const opt = page.locator('[role="option"]:not([data-slug=""])[data-slug]').first()
    await expect(opt).toBeVisible()
    const slug = (await opt.getAttribute('data-slug'))!
    await opt.click()
    await urlExpect(page).toHaveURL(new RegExp(`categoria=${slug}`))
    await expect(trigger).toContainText('Servicios de')
  })

  test('ubicación: elegir barrio actualiza la URL', async ({ page }) => {
    await page.goto('/buscar')
    await page.getByRole('main').getByRole('button', { name: 'Ubicación' }).click()
    await page.getByRole('option', { name: 'Palermo' }).click()
    await urlExpect(page).toHaveURL(/barrio=Palermo/)
    await expect(page.getByRole('main').getByRole('button', { name: 'Ubicación' })).toContainText('Palermo')
  })

  test('precio: rango mín/máx actualiza la URL y los resultados', async ({ page }) => {
    await page.goto('/buscar')
    const scope = await filtersScope(page)
    await scope.getByPlaceholder('Precio mín.').fill('999999999')
    if (isDesktop(page)) await scope.getByPlaceholder('Precio máx.').click() // blur del mínimo
    await applyIfSheet(page, scope)
    await urlExpect(page).toHaveURL(/precioMin=999999999/)
    await expect(page.getByText('0 resultados')).toBeVisible()
    await expect(page.getByText(/No encontramos profesionales/)).toBeVisible()

    // Rango máximo
    const scope2 = await filtersScope(page)
    await scope2.getByPlaceholder('Precio mín.').fill('')
    await scope2.getByPlaceholder('Precio máx.').fill('1000000000')
    if (isDesktop(page)) await scope2.getByPlaceholder('Precio mín.').click()
    await applyIfSheet(page, scope2)
    await urlExpect(page).toHaveURL(/precioMax=1000000000/)
    await urlExpect(page).not.toHaveURL(/precioMin=/)
  })

  test('orden: cada opción actualiza la URL', async ({ page }) => {
    await page.goto('/buscar')
    for (const value of ['precio_asc', 'precio_desc', 'recientes']) {
      const scope = await filtersScope(page)
      await scope.locator('select[aria-label="Ordenar por"]:visible').selectOption(value)
      await applyIfSheet(page, scope)
      await urlExpect(page).toHaveURL(new RegExp(`sort=${value}`))
    }
  })

  test('limpiar: quita todos los filtros y conserva el servicio', async ({ page }) => {
    await page.goto('/buscar?servicio=masajes&barrio=Palermo&precioMin=100&sort=precio_asc')
    if (!isDesktop(page)) {
      // precio + orden => 2 activos dentro del sheet
      await expect(page.getByTestId('filters-badge')).toHaveText('2')
    }
    await page.getByRole('button', { name: 'Limpiar filtros' }).click()
    await urlExpect(page).toHaveURL(/servicio=masajes/)
    await urlExpect(page).not.toHaveURL(/barrio=|precioMin=|sort=|categoria=/)
    await expect(page.getByRole('button', { name: 'Limpiar filtros' })).toBeHidden()
  })

  test('limpiar desde el sheet (mobile)', async ({ page }) => {
    test.skip(isDesktop(page), 'El sheet solo existe en mobile/tablet')
    await page.goto('/buscar?precioMax=5000&sort=recientes')
    const scope = (await filtersScope(page)) as Locator
    await expect(scope.getByPlaceholder('Precio máx.')).toHaveValue('$5.000')
    await scope.getByRole('button', { name: 'Limpiar' }).click()
    await urlExpect(page).not.toHaveURL(/precioMax=|sort=/)
    await expect(page.getByTestId('filters-badge')).toHaveCount(0)
  })
})
