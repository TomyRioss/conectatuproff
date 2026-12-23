// Capturas y videos del flujo de servicios. Las escrituras a /api/** se simulan.
// Uso: node scripts/qa/captura-servicios.mjs [baseUrl] [popup,admin,perfil] [movil,escritorio]
// Lee credenciales de CREDENTIALS.md (nunca se imprimen; los videos arrancan ya logueados).
import { readFileSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE = process.argv[2] ?? "http://localhost:3000";
const GROUPS = (process.argv[3] ?? "popup,admin,perfil").split(",");
const DEVICES = {
  movil: { width: 375, height: 812, tag: "movil-375" },
  escritorio: { width: 1280, height: 800, tag: "escritorio-1280" },
};
const PICKED = (process.argv[4] ?? "movil,escritorio").split(",");
const OUT = path.join(process.env.USERPROFILE, "Downloads", "conectatuproff-servicios");
const RAW = path.join(tmpdir(), `captura-servicios-${process.pid}`);
mkdirSync(OUT, { recursive: true });

const creds = readFileSync("CREDENTIALS.md", "utf8");
const email = creds.match(/Email:\s*(\S+)/)?.[1];
const password = creds.match(/Password:\s*(\S+)/)?.[1];
if (!email || !password) throw new Error("sin credenciales en CREDENTIALS.md");

// Corre en la página: oculta la insignia de Next y difumina email, teléfono y DNI.
function privacy() {
  const re = /[\w.+-]+@[\w-]+\.\w+|\b\d{2}\.\d{3}\.\d{3}\b|\+?\d(?:[\s()-]{0,2}\d){7,}/;
  const hit = (s) => !!s && !s.includes("$") && re.test(s);
  const blur = (el) => el.style.filter !== "blur(7px)" && (el.style.filter = "blur(7px)");
  const scan = () => {
    if (!document.body) return;
    if (!document.getElementById("qa-hide")) {
      const style = document.createElement("style");
      style.id = "qa-hide";
      style.textContent = "nextjs-portal{display:none!important}";
      document.head.appendChild(style);
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (el && !/^(SCRIPT|STYLE)$/.test(el.tagName) && hit(n.nodeValue)) blur(el);
    }
    document.querySelectorAll("input,textarea").forEach((i) => {
      if (i.type === "email" || i.type === "tel" || hit(i.value)) blur(i);
    });
  };
  new MutationObserver(scan).observe(document, { childList: true, subtree: true, characterData: true });
  setInterval(scan, 300);
}

const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });

/** Simula toda escritura; `services` es la lista en memoria que ven los GET del panel. */
async function mock(context, services) {
  await context.route("**/api/**", async (route) => {
    const req = route.request();
    const { pathname } = new URL(req.url());
    const method = req.method();
    if (pathname.startsWith("/api/auth/")) return route.continue();
    const isList = pathname === "/api/profesional/servicios";
    const id = pathname.match(/^\/api\/profesional\/servicios\/([^/]+)$/)?.[1];
    if (["GET", "HEAD", "OPTIONS"].includes(method)) {
      return isList && services ? route.fulfill(json(services)) : route.continue();
    }
    const body = () => {
      try { return req.postDataJSON() ?? {}; } catch { return {}; }
    };
    if (isList && method === "POST") {
      const created = { id: "srv-demo", description: null, modality: null, imageUrl: null, status: "ACTIVE", ...body() };
      services?.push(created);
      return route.fulfill(json(created, 201));
    }
    if (id && services) {
      const i = services.findIndex((s) => s.id === id);
      if (method === "DELETE" && i >= 0) services.splice(i, 1);
      if (method === "PATCH" && i >= 0) Object.assign(services[i], body());
    }
    return route.fulfill(json({ ok: true, id: id ?? "srv-demo" }));
  });
}

async function go(page, url) {
  for (let i = 0; i < 3; i++) {
    const res = await page.goto(BASE + url, { timeout: 45000 });
    if (!res || res.status() < 500) break;
    await page.waitForTimeout(2000);
  }
  await page.waitForLoadState("networkidle", { timeout: 12000 }).catch(() => {});
}

/** Recorre la página para que carguen las imágenes y vuelve arriba. */
async function warm(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
}

const show = async (page, locator, block = "start") => {
  await locator.evaluate((el, b) => el.scrollIntoView({ behavior: "smooth", block: b }), block);
  await page.waitForTimeout(1200);
  if (block !== "start") return;
  // Si el header o la barra fija tapan el inicio, baja el elemento hasta que se vea.
  await locator.evaluate((el) => {
    const bars = [...document.querySelectorAll("header, nav")]
      .filter((n) => /^(sticky|fixed)$/.test(getComputedStyle(n).position))
      .map((n) => n.getBoundingClientRect())
      .filter((r) => r.width >= innerWidth / 2 && r.height < 200)
      .sort((a, b) => a.top - b.top);
    const covered = bars.reduce((y, r) => (r.top <= y + 1 ? Math.max(y, r.bottom) : y), 0);
    const gap = el.getBoundingClientRect().top - covered - 16;
    if (gap < 0) window.scrollBy({ top: gap, behavior: "smooth" });
  });
  await page.waitForTimeout(600);
};
const shot = async (page, name, dev) => {
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, `${name}-${dev.tag}.png`) });
  console.log("png", `${name}-${dev.tag}`);
};
const pause = (page, ms = 1500) => page.waitForTimeout(ms);
const dialog = (page) => page.getByRole("dialog").last();

async function scrollThrough(page, step) {
  const max = await page.evaluate(() => document.body.scrollHeight - window.innerHeight);
  for (let y = 0, n = 0; y < max && n < 14; y += step, n++) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "smooth" }), y);
    await pause(page, 900);
  }
}

const browser = await chromium.launch({ channel: "chrome", headless: true });
const failures = [];
try {
  const auth = await browser.newContext();
  const loginPage = await auth.newPage();
  await go(loginPage, "/profesional/login");
  await loginPage.getByPlaceholder("tu@email.com").fill(email, { timeout: 15000 });
  await loginPage.getByPlaceholder(/nimo 8 caracteres/).fill(password, { timeout: 15000 });
  await loginPage.getByRole("button", { name: "Ingresar", exact: true }).click();
  await loginPage.waitForURL((u) => !u.pathname.endsWith("/login"), { timeout: 45000 });
  const state = await auth.storageState();
  const res = await auth.request.get(BASE + "/api/profesional/servicios", { timeout: 45000 });
  const real = res.ok() ? await res.json() : [];
  console.log("servicios reales:", real.length);
  const demo = real.length
    ? real
    : [{ id: "srv-demo", title: "Clase de pilates individual", price: 20000, durationMin: 60, status: "ACTIVE", description: null, modality: null, imageUrl: null }];
  await auth.close();

  async function run(label, dev, { services, video }, body) {
    const dir = path.join(RAW, `${label}-${dev.tag}`);
    const context = await browser.newContext({
      viewport: { width: dev.width, height: dev.height },
      storageState: state,
      ...(video ? { recordVideo: { dir, size: { width: dev.width, height: dev.height } } } : {}),
    });
    await context.addInitScript(privacy);
    await mock(context, services);
    const started = Date.now();
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    let skip = 0;
    try {
      await body(page, () => (skip = (Date.now() - started) / 1000));
    } catch (e) {
      failures.push(`${label}-${dev.tag}: ${e.message.split("\n")[0]}`);
      await page.screenshot({ path: path.join(RAW, `error-${label}-${dev.tag}.png`) }).catch(() => {});
    }
    const rec = page.video();
    await context.close();
    if (rec) {
      const out = path.join(OUT, `${label}-${dev.tag}.mp4`);
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", skip.toFixed(2), "-i", await rec.path(), "-t", "39",
        "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", out]);
      console.log("mp4", `${label}-${dev.tag}`);
    }
  }

  for (const key of PICKED) {
    const dev = DEVICES[key];

    if (GROUPS.includes("popup")) {
      await run("popup-primer-servicio", dev, { services: [], video: true }, async (page, ready) => {
        await go(page, "/profesional/perfil?bienvenida=1");
        const d = dialog(page);
        await d.getByLabel("Categoría").locator("option").nth(1).waitFor({ state: "attached" });
        ready();
        await pause(page);
        await shot(page, "popup-vacio", dev);
        await d.getByRole("button", { name: "Publicar servicio" }).click();
        await pause(page, 1800);
        await shot(page, "popup-errores", dev);
        await d.getByLabel("Nombre del servicio").pressSequentially("Clase de pilates individual", { delay: 50 });
        await d.getByLabel("Categoría").selectOption({ index: 1 });
        await pause(page, 600);
        await d.getByLabel("Precio (ARS)").pressSequentially("20000", { delay: 100 });
        await d.getByLabel("Duración").selectOption("60");
        await pause(page);
        await d.getByRole("button", { name: "Publicar servicio" }).click();
        await page.getByRole("dialog", { name: "Tu servicio ya está publicado" }).waitFor();
        await pause(page, 2000);
        await shot(page, "popup-exito", dev);
        await page.keyboard.press("Escape");
        await show(page, page.locator("#mis-servicios"), "center");
        await pause(page);
      });
    }

    if (GROUPS.includes("admin")) {
      const services = structuredClone(demo);
      await run("administrar-servicios", dev, { services, video: true }, async (page, ready) => {
        await go(page, "/profesional/perfil");
        const section = page.locator("#mis-servicios");
        const card = section.getByTestId("manage-service").first();
        await card.waitFor();
        await warm(page);
        ready();
        await pause(page, 800);
        await show(page, section);
        await shot(page, "panel-mis-servicios", dev);
        const toggle = card.getByRole("button", { name: /^(Pausar|Activar) / });
        if (await toggle.count()) {
          await toggle.click();
          await pause(page, 2000);
          await toggle.click();
          await pause(page, 2000);
        }
        await card.getByRole("button", { name: /^Eliminar / }).click();
        await pause(page);
        await shot(page, "confirmar-eliminar", dev);
        await dialog(page).getByRole("button", { name: "Cancelar" }).click();
        await pause(page, 800);
        await card.getByRole("button", { name: /^Eliminar / }).click();
        await pause(page, 900);
        await dialog(page).getByRole("button", { name: "Eliminar servicio" }).click();
        await pause(page, 2500);
      });

      await run("admin-paginas", dev, { services: null, video: false }, async (page) => {
        await go(page, "/profesional/servicios");
        await warm(page);
        await shot(page, "profesional-servicios", dev);
        const target = real.find((s) => s.status !== "DRAFT");
        if (!target) throw new Error("sin servicio publicado: no hay captura de edición con Guardar");
        await go(page, `/profesional/servicios/${target.id}/editar`);
        await page.getByRole("button", { name: "Guardar", exact: true }).waitFor();
        await warm(page);
        await shot(page, "editar-guardar", dev);
      });
    }

    if (GROUPS.includes("perfil")) {
      await run("perfil-publico", dev, { services: null, video: true }, async (page, ready) => {
        await go(page, "/perfil/profesional/zukkodev");
        await page.locator("#servicios").waitFor();
        await warm(page);
        ready();
        await pause(page);
        await shot(page, "publico-zukkodev-arriba", dev);
        await show(page, page.locator("#servicios"));
        await shot(page, "publico-zukkodev-servicios", dev);
        await show(page, page.locator("#profesional"));
        await shot(page, "publico-zukkodev-profesional", dev);
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
        await pause(page);
        await scrollThrough(page, Math.round(dev.height * 0.6));
      });
      await run("sin-servicios", dev, { services: null, video: false }, async (page) => {
        await go(page, "/perfil/profesional/ana_lopez");
        await warm(page);
        await shot(page, "publico-ana_lopez-sin-servicios", dev);
      });
    }
  }
} finally {
  await browser.close().catch(() => {});
  if (failures.length) {
    console.log("FALLAS:\n" + failures.join("\n") + `\ncapturas de error en ${RAW}`);
    process.exitCode = 1;
  } else {
    rmSync(RAW, { recursive: true, force: true });
  }
}
