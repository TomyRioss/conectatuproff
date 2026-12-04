import { test, expect } from '@playwright/test'

// Diálogo "Buscar con IA" debe quedar centrado (horizontal y vertical) en mobile y desktop.
// Sin escrituras ni llamadas a la API de IA: solo se abre y se mide.

test('BUSCAR CON IA: diálogo centrado en el viewport', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Buscar con IA' }).first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: 'Buscar con IA' })).toBeVisible()
  await expect(
    dialog.getByText('Describí lo que necesitás y completamos servicio y zona por vos.'),
  ).toBeVisible()
  await expect(dialog.getByPlaceholder(/Necesito un masajista en Palermo/)).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Completar búsqueda' })).toBeVisible()

  // Esperar fin de animación (zoom-in) antes de medir.
  await page.waitForTimeout(500)
  const vp = page.viewportSize()!
  const box = (await dialog.boundingBox())!
  const dx = Math.abs(box.x + box.width / 2 - vp.width / 2)
  const dy = Math.abs(box.y + box.height / 2 - vp.height / 2)
  expect(dx, `centro horizontal (box=${JSON.stringify(box)})`).toBeLessThanOrEqual(2)
  expect(dy, `centro vertical (box=${JSON.stringify(box)})`).toBeLessThanOrEqual(2)
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(vp.width)
  expect(box.y).toBeGreaterThanOrEqual(0)
  expect(box.y + box.height).toBeLessThanOrEqual(vp.height)
})
