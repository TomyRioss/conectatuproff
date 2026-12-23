// Capturas de la sección #para-profesionales de la home, sin login.
// Uso: node scripts/qa/captura-home-agenda.mjs [baseUrl]  (default http://localhost:3000)
// Guarda en ~/Downloads/conectatuproff-servicios/. Siempre termina (timeout forzado 60s).
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3000";
const outDir = join(homedir(), "Downloads", "conectatuproff-servicios");
const FOOTER_PEEK = 210;
// Solo para la captura: insignia de desarrollo de Next y botones flotantes de chat.
const HIDE_OVERLAYS = `
  nextjs-portal,
  button[aria-label="Mostrar asistente"],
  div.fixed:has(button[aria-label="Abrir asistente"]),
  div.fixed:has(button[aria-label="Minimizar chat"]) { display: none !important; }
`;
const SHOTS = [
  { file: "home-agenda-escritorio-1280.png", width: 1280, height: 800 },
  { file: "home-agenda-tablet-768.png", width: 768, height: 1024 },
  { file: "home-agenda-movil-375.png", width: 375, height: 812 },
  { file: "home-agenda-masajista-1280.png", width: 1280, height: 800, rubro: "Masajista" },
];

const kill = setTimeout(() => {
  console.error("timeout forzado 60s");
  process.exit(2);
}, 60000);

mkdirSync(outDir, { recursive: true });
let browser;
try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  for (const { file, width, height, rubro } of SHOTS) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    await page.goto(base, { waitUntil: "load", timeout: 30000 });
    await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
    await page.addStyleTag({ content: HIDE_OVERLAYS });
    const section = page.locator("#para-profesionales");
    await section.scrollIntoViewIfNeeded({ timeout: 10000 });
    if (rubro) {
      await section.getByText(rubro, { exact: true }).click({ timeout: 10000 });
      if (!(await section.getByRole("radio", { name: rubro }).isChecked())) {
        throw new Error(`no quedó elegido ${rubro}`);
      }
    }
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.scrollTo({ top: 0, behavior: "instant" });
    });
    await page.mouse.move(0, 0);
    await page.waitForTimeout(400);
    const clip = await page.evaluate((peek) => {
      const s = document.querySelector("#para-profesionales").getBoundingClientRect();
      const f = document.querySelector("footer").getBoundingClientRect();
      return {
        x: 0,
        y: s.top + window.scrollY,
        width: document.documentElement.clientWidth,
        height: f.top + Math.min(peek, f.height) - s.top,
      };
    }, FOOTER_PEEK);
    const path = join(outDir, file);
    await page.screenshot({ path, fullPage: true, clip, animations: "disabled" });
    console.log(path);
    await page.close();
  }
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => {});
  clearTimeout(kill);
}
