// Mide el Navbar sin login. Uso: QA_W=375 node scripts/qa/_navbar-measure.mjs <url> <shot.png>
import { chromium } from "playwright-core";
const url = process.argv[2] ?? "http://localhost:3210/";
const shot = process.argv[3] ?? "scripts/qa/navbar-last.png";
const W = Number(process.env.QA_W ?? 375);
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: W, height: 300 } });
  await page.goto(url, { timeout: 45000 });
  await page.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
  await page.waitForSelector("nav a", { timeout: 15000 });
  await page.waitForTimeout(800);
  const data = await page.evaluate(() => {
    const nav = document.querySelector("nav");
    const vw = window.innerWidth;
    const m = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return { x: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height), fs: cs.fontSize, lines: Math.round(r.height / parseFloat(cs.lineHeight === "normal" ? parseFloat(cs.fontSize) * 1.2 : cs.lineHeight)) };
    };
    const vis = [...nav.querySelectorAll("a,button")].filter((e) => e.getBoundingClientRect().width > 0);
    const byText = (t) => vis.find((e) => e.textContent.trim().startsWith(t));
    return {
      vw, scrollW: document.scrollingElement.scrollWidth, navH: Math.round(nav.getBoundingClientRect().height),
      logo: m(vis.find((e) => e.getAttribute("href") === "/")),
      sos: m(byText("Profesional")), buscar: m(byText("Busca")), explorar: m(byText("Explorar")),
      visible: vis.map((e) => (e.textContent.trim() || e.getAttribute("aria-label")).slice(0, 20)),
    };
  });
  await page.screenshot({ path: shot, clip: { x: 0, y: 0, width: W, height: 130 } });
  console.log(JSON.stringify(data));
} finally { await browser.close().catch(() => {}); }
