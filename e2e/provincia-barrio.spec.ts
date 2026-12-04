import { test, expect, type Page } from "@playwright/test"

// Mock de georef: evita depender de la API externa.
async function mockGeoref(page: Page) {
  await page.route("**/apis.datos.gob.ar/georef/api/provincias*", (route) =>
    route.fulfill({
      json: { provincias: [{ id: "02", nombre: "Ciudad Autónoma de Buenos Aires" }, { id: "06", nombre: "Buenos Aires" }] },
    })
  )
}

test.describe("Hero: Provincia y Barrio", () => {
  test("misma fila, 2 columnas iguales, con separación horizontal", async ({ page }) => {
    await mockGeoref(page)
    await page.goto("/")
    const prov = page.getByRole("button", { name: "Provincia" })
    const barrio = page.getByRole("button", { name: "Barrio" })
    await expect(prov).toBeVisible()
    const a = (await prov.boundingBox())!
    const b = (await barrio.boundingBox())!
    expect(Math.abs(a.y - b.y), "mismo top").toBeLessThan(1)
    expect(Math.abs(a.width - b.width), "mismo ancho").toBeLessThan(1)
    expect(b.x - (a.x + a.width), "gap horizontal").toBeGreaterThanOrEqual(6)
  })

  test("seleccionar provincia y barrio funciona; dropdown dentro del viewport", async ({ page }) => {
    await mockGeoref(page)
    await page.goto("/")
    const vw = page.viewportSize()!.width
    const prov = page.getByRole("button", { name: "Provincia" })
    const barrio = page.getByRole("button", { name: "Barrio" })
    await expect(barrio).toBeDisabled()

    await prov.click()
    let box = (await page.locator("[data-radix-popper-content-wrapper]").boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(vw)
    await page.getByRole("option", { name: "Ciudad Autónoma de Buenos Aires" }).click()
    await expect(prov).toContainText("Ciudad Autónoma")

    await expect(barrio).toBeEnabled()
    await barrio.click()
    box = (await page.locator("[data-radix-popper-content-wrapper]").boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(vw)
    await page.getByRole("option", { name: "Palermo" }).click()
    await expect(barrio).toContainText("Palermo")
  })
})
