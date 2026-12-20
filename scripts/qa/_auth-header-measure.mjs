// Mide el header de AuthShell sin login. Uso: QA_W=375 node scripts/qa/_auth-header-measure.mjs <url> <shot.png>
import { chromium } from "playwright-core";
const url = process.argv[2] ?? "http://localhost:3102/profesional/register";
const shot = process.argv[3] ?? "scripts/qa/auth-header-last.png";
const W = Number(process.env.QA_W ?? 375);
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: W, height: 500 } });
  await page.goto(url, { timeout: 120000 });
  await page.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
  await page.waitForSelector('a[href="/"]', { timeout: 15000 });
  await page.waitForTimeout(800);
  const data = await page.evaluate(() => {
    const vw = window.innerWidth;
    const logo = document.querySelector('a[href="/"]');
    const header = logo.parentElement;
    const m = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const lh = cs.lineHeight === "normal" ? parseFloat(cs.fontSize) * 1.2 : parseFloat(cs.lineHeight);
      return { x: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height), fs: cs.fontSize, lines: Math.round(r.height / lh) };
    };
    const action = header.children[1];
    const link = action?.querySelector("a");
    return { vw, scrollW: document.scrollingElement.scrollWidth, header: m(header), logo: m(logo), action: m(action), link: m(link), actionText: action?.textContent.trim() };
  });
  await page.screenshot({ path: shot, clip: { x: 0, y: 0, width: W, height: Number(process.env.QA_H ?? 120) } });
  console.log(JSON.stringify(data));
} finally { await browser.close().catch(() => {}); }
