import { test, expect } from '@playwright/test'

// Banner "¿Sos profesional?" de la home: espaciado y enlaces. Anónimo, sin escrituras.
// El href + click del CTA principal ya se navega en publico.spec.ts (CTA BANNER PROFESIONAL).

test.describe('Home — banner profesional', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('la agenda queda separada del footer por 48 px o más', async ({ page }) => {
    const figure = page.locator('#para-profesionales figure')
    const footer = page.locator('footer')
    await figure.scrollIntoViewIfNeeded()
    await expect(figure).toBeVisible()
    await expect(footer).toBeVisible()

    // poll: el layout puede moverse mientras cargan fuentes e imágenes.
    await expect
      .poll(async () => {
        const figureBox = await figure.boundingBox()
        const footerBox = await footer.boundingBox()
        if (!figureBox || !footerBox) return -1
        return footerBox.y - (figureBox.y + figureBox.height)
      })
      .toBeGreaterThanOrEqual(48)
  })

  test('"Crear perfil gratis" apunta al login profesional y mide 44 px o más', async ({ page }) => {
    const cta = page.locator('#para-profesionales').getByRole('link', { name: 'Crear perfil gratis' })
    await expect(cta).toBeVisible()
    await expect(cta).toHaveAttribute('href', '/profesional/login')
    const box = await cta.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.height).toBeGreaterThanOrEqual(44)
  })

  test('"Ver cómo funciona" lleva a #como-funciona', async ({ page }) => {
    const link = page.locator('#para-profesionales').getByRole('link', { name: 'Ver cómo funciona' })
    await expect(link).toHaveAttribute('href', '#como-funciona')
    await link.click()
    await expect(page).toHaveURL(/#como-funciona$/)
    await expect(page.locator('#como-funciona')).toBeInViewport()
  })
})
