// Captura de la sección #servicios (ProfCards). Uso: QA_W=375 node scripts/qa/pro-badge-shot.mjs <url> <out.png>
import { chromium } from "playwright-core";
const [url = "http://localhost:3102/", out = "scripts/qa/pro-badge-shot.png"] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: Number(process.env.QA_W ?? 375), height: 846 } });
  await page.goto(url, { timeout: 60000 });
  const grid = page.locator("#servicios .grid").first();
  await grid.waitFor({ timeout: 30000 });
  await grid.scrollIntoViewIfNeeded();
  await grid.screenshot({ path: out });
} finally {
  await browser.close();
}
