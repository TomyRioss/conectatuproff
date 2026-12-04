import { test, expect, type Page } from "@playwright/test"

const AUTH_ROUTES = [
  "/login",
  "/register",
  "/register/cliente",
  "/register/profesional",
  "/register/completar",
  "/profesional/login",
  "/profesional/register",
  "/owner/login",
  "/pendiente",
]

// Botón flotante: "Ayuda" (abierto) o globo "Mostrar asistente" (minimizado).
const widget = (page: Page) => page.getByRole("button", { name: /Abrir asistente|Mostrar asistente/ })

// Reintenta la carga: el dev server puede devolver 500 transitorios.
async function gotoOk(page: Page, path: string) {
  await expect(async () => {
    const res = await page.goto(path)
    expect(res?.status()).toBeLessThan(500)
  }).toPass({ timeout: 40_000 })
  await page.waitForLoadState("networkidle").catch(() => {})
}

test.describe("Chatbot flotante", () => {
  test.setTimeout(90_000)

  test("aparece en home", async ({ page }) => {
    await gotoOk(page, "/")
    await expect(widget(page)).toBeVisible()
  })

  for (const route of AUTH_ROUTES) {
    test(`no aparece en ${route}`, async ({ page }) => {
      await gotoOk(page, route)
      // Hidratación completa: esperar a que el layout cliente se monte.
      await page.waitForTimeout(1_500)
      await expect(widget(page)).toHaveCount(0)
    })
  }
})
