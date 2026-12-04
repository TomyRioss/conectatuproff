import { test, expect, type Page } from "@playwright/test"

const FOOTER_PATH = "/explore"
const EXPECTED_HREFS = [
  "/buscar",
  "/explore",
  "/explore/profesionales",
  "/#como-funciona",
  "/#para-profesionales",
  "/register/profesional",
  "/profesional/login",
  "/login",
  "/register",
  "/register/cliente",
  "/favoritos",
]

// Reintenta la carga: el dev server puede devolver 500 transitorios (Turbopack bajo carga).
async function gotoFooterPage(page: Page, path = FOOTER_PATH) {
  await expect(async () => {
    await page.goto(path)
    await expect(page.getByRole("contentinfo")).toBeVisible({ timeout: 5_000 })
  }).toPass({ timeout: 40_000 })
}

test.describe("Footer", () => {
  test.setTimeout(90_000)
  test("todos los links existen y responden 200", async ({ page, request }) => {
    await gotoFooterPage(page)
    const hrefs = await page.getByRole("contentinfo").locator("a[href]").evaluateAll((els) =>
      els.map((e) => e.getAttribute("href") as string)
    )
    const unique = [...new Set(hrefs)]
    for (const h of EXPECTED_HREFS) expect(unique, `falta ${h}`).toContain(h)

    for (const href of unique) {
      const path = href.split("#")[0] || "/"
      // Reintenta 5xx: el dev server (Turbopack) puede dar 500 transitorios durante recompilaciones.
      let status = 0
      for (let i = 0; i < 5; i++) {
        status = (await request.get(path)).status()
        if (status < 500) break
        await page.waitForTimeout(1500)
      }
      expect(status, `${href} -> ${status}`).toBe(200)
    }
  })

  test("los anclas #como-funciona y #para-profesionales existen en home", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("#como-funciona")).toHaveCount(1)
    await expect(page.locator("#para-profesionales")).toHaveCount(1)
  })

  test("mobile 375: links visibles sin acordeones, sin overflow y sin CTA verde", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 846 })
    await gotoFooterPage(page)
    const footer = page.getByRole("contentinfo")
    await footer.scrollIntoViewIfNeeded()

    await expect(footer.locator("details")).toHaveCount(0)
    const links = footer.locator("a[href]")
    const n = await links.count()
    expect(n).toBeGreaterThanOrEqual(EXPECTED_HREFS.length)
    for (let i = 0; i < n; i++) await expect(links.nth(i)).toBeVisible()

    await expect(footer.locator("a.bg-brand-green")).toHaveCount(0)
    const overflow = await page.evaluate(
      () => document.scrollingElement!.scrollWidth > window.innerWidth
    )
    expect(overflow).toBe(false)
  })

  test("mobile 375: el botón flotante Ayuda no tapa el copyright", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 846 })
    await gotoFooterPage(page)
    const help = page.getByRole("button", { name: "Abrir asistente" })
    await expect(help).toBeVisible()
    const copy = page.getByRole("contentinfo").getByText(/Todos los derechos reservados/)
    // La página puede crecer mientras cargan imágenes: reintenta hasta que el scroll al fondo se estabilice.
    await expect(async () => {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      const a = await help.boundingBox()
      const b = await copy.boundingBox()
      expect(a && b).toBeTruthy()
      expect(a!.y, "Ayuda debe quedar debajo del copyright").toBeGreaterThanOrEqual(b!.y + b!.height)
    }).toPass({ timeout: 15_000 })
  })

  for (const width of [375, 1280]) {
    test(`${width}: dos botones (profesional y cliente) lado a lado, mismo alto h-11`, async ({ page }) => {
      await page.setViewportSize({ width, height: 846 })
      await gotoFooterPage(page)
      const footer = page.getByRole("contentinfo")
      const pro = footer.getByRole("link", { name: "Publicá tu servicio" })
      const cli = footer.getByRole("link", { name: "Buscá un profesional" })
      await expect(pro).toHaveAttribute("href", "/register/profesional")
      await expect(cli).toHaveAttribute("href", "/buscar")
      const a = (await pro.boundingBox())!
      const b = (await cli.boundingBox())!
      expect(a.height).toBe(44)
      expect(b.height).toBe(44)
      expect(Math.abs(a.y - b.y), "misma fila").toBeLessThan(1)
      expect(b.x).toBeGreaterThan(a.x + a.width - 1)
      // El texto no debe desbordar el botón.
      const overflow = await cli.evaluate((el) => el.scrollWidth > el.clientWidth)
      expect(overflow).toBe(false)
    })
  }

  test("desktop 1280: marca + 3 grupos en columnas", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await gotoFooterPage(page)
    const tops = await page
      .locator("footer nav h2")
      .evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)))
    expect(tops).toHaveLength(3)
    expect(new Set(tops).size).toBe(1)
  })
})
