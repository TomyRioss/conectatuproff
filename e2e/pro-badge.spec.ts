import { test, expect } from '@playwright/test'

// Badge premium en cards de profesional: [corona] Pro + (pill), junto al nombre.

test('ProfCard premium muestra corona + texto "Pro +" junto al nombre', async ({ page }) => {
  await page.goto('/')
  await page.locator('#servicios').getByTestId('pro-badge').first().waitFor({ timeout: 20_000 }).catch(() => {})

  const badge = page.locator('#servicios').getByTestId('pro-badge').first()
  test.skip((await badge.count()) === 0, 'Sin profesionales premium en home')
  await badge.scrollIntoViewIfNeeded()

  await expect(badge).toHaveAttribute('aria-label', 'Profesional Pro +')
  await expect(badge).toHaveAttribute('title', 'Profesional Pro +')
  await expect(badge).toHaveText('Pro +')

  const icon = badge.locator('svg.lucide-crown')
  const label = badge.getByText('Pro +')
  await expect(icon).toBeVisible()
  await expect(label).toBeVisible()

  const [i, l, b] = await Promise.all([icon.boundingBox(), label.boundingBox(), badge.boundingBox()])
  // Ícono a la izquierda del texto, misma fila.
  expect(l!.x).toBeGreaterThanOrEqual(i!.x + i!.width - 1)
  expect(Math.abs(i!.y + i!.height / 2 - (l!.y + l!.height / 2))).toBeLessThan(6)
  // Pill compacta (no círculo solo-ícono).
  expect(b!.width).toBeGreaterThan(b!.height * 1.8)

  // Misma fila que el nombre (h3), a su derecha, sin desbordar la card.
  const row = badge.locator('xpath=..')
  const name = row.locator('h3')
  const n = await name.boundingBox()
  expect(b!.x).toBeGreaterThanOrEqual(n!.x + n!.width - 1)
  expect(Math.abs(b!.y + b!.height / 2 - (n!.y + n!.height / 2))).toBeLessThan(14)
  const card = badge.locator('xpath=ancestor::a[1]')
  const c = await card.boundingBox()
  expect(b!.x + b!.width).toBeLessThanOrEqual(c!.x + c!.width)
})
