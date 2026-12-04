import { chromium } from "playwright-core";
const [url, w, out] = [process.argv[2], Number(process.argv[3]), process.argv[4]];
const b = await chromium.launch({ channel: "chrome", headless: true });
try {
  const p = await b.newPage({ viewport: { width: w, height: 846 } });
  await p.goto(url, { timeout: 60000, waitUntil: "domcontentloaded" });
  await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await p.waitForTimeout(500);
  await p.screenshot({ path: out + "-bottom.png" });
  await p.getByRole("contentinfo").screenshot({ path: out + "-footer.png" });
  console.log(JSON.stringify(await p.evaluate(() => ({ vw: innerWidth, sw: document.scrollingElement.scrollWidth, footerH: document.querySelector("footer").getBoundingClientRect().height }))));
} finally { await b.close(); }
