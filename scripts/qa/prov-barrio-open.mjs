import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const w of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width: w, height: 846 } });
    await page.goto("http://localhost:3102/", { timeout: 30000 });
    await page.getByRole("button", { name: "Provincia" }).click();
    await page.getByRole("option").first().waitFor({ timeout: 15000 });
    await page.getByRole("option", { name: /Ciudad Aut/ }).click();
    await page.getByRole("button", { name: "Barrio" }).click();
    await page.getByRole("option", { name: "Palermo" }).waitFor();
    const r = await page.locator("[data-radix-popper-content-wrapper]").boundingBox();
    console.log(w, JSON.stringify({ popX: r.x, popRight: r.x + r.width, vw: w }));
    await page.screenshot({ path: `scripts/qa/prov-barrio-open-${w}.png` });
    await page.close();
  }
} finally { await browser.close(); }
