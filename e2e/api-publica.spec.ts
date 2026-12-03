import { test, expect, type Browser, type APIRequestContext } from "@playwright/test";

// Secciones 13 (API — Auth y registro) y 14 (API — Públicas) de docs/FEATURE-MAP.md.
// Regla: nunca se envía una mutación que llegue a la DB. Las mutaciones públicas
// solo se prueban con payloads que el código rechaza ANTES de tocar prisma/email/IA.

const CLIENT_EMAIL = process.env.E2E_CLIENT_EMAIL;
const CLIENT_PASSWORD = process.env.E2E_CLIENT_PASSWORD;

async function loginRequest(
  browser: Browser,
  path: string,
  email: string,
  password: string,
): Promise<APIRequestContext> {
  const page = await browser.newPage();
  await page.goto(path);
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').first().fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.endsWith("/login"), { timeout: 20_000 });
  return page.request;
}

test.describe("13. API — Auth y registro", () => {
  test("API NEXTAUTH (mutación)", async ({ request }) => {
    // Solo GET (lectura). El POST de credenciales inicia sesión y escribe lastActivity.
    const providers = await request.get("/api/auth/providers");
    expect(providers.status()).toBe(200);
    expect(await providers.json()).toHaveProperty("credentials");

    const csrf = await request.get("/api/auth/csrf");
    expect(csrf.status()).toBe(200);
    expect(typeof (await csrf.json()).csrfToken).toBe("string");

    const session = await request.get("/api/auth/session");
    expect(session.status()).toBe(200);
    const body = await session.json();
    expect(body?.user ?? null).toBeNull();
  });

  test("API CHECK USERNAME", async ({ request }) => {
    const short = await request.get("/api/register/check-username?username=ab");
    expect([200, 429]).toContain(short.status());
    if (short.status() === 200) expect(await short.json()).toEqual({ available: null });

    const res = await request.get("/api/register/check-username?username=e2e_usuario_inexistente_zz");
    expect([200, 429]).toContain(res.status());
    if (res.status() === 200) expect(typeof (await res.json()).available).toBe("boolean");
  });

  test("API REGISTRAR CLIENTE (mutación)", async ({ request }) => {
    // Body vacío: zod rechaza con 400 antes de prisma.user.create. Rate limit 5/h por IP.
    const res = await request.post("/api/register/cliente", { data: {} });
    expect([400, 429]).toContain(res.status());
    if (res.status() === 400) expect((await res.json()).error).toBe("VALIDATION");
  });

  test("API REGISTRAR PROFESIONAL (mutación)", async ({ request }) => {
    // FormData incompleto: zod rechaza con 400 antes de prisma.user.create. Rate limit 5/h por IP.
    const res = await request.post("/api/register/profesional", { multipart: { firstName: "" } });
    expect([400, 429]).toContain(res.status());
    if (res.status() === 400) expect((await res.json()).error).toBe("VALIDATION");
  });

  test("API COMPLETAR REGISTRO (auth) (mutación)", async ({ request }) => {
    // Sin sesión: 401 antes de leer el body o tocar la DB.
    const res = await request.post("/api/register/completar", { data: {} });
    expect([401, 429]).toContain(res.status());
  });

  test("API ME (auth)", async ({ request }) => {
    const res = await request.get("/api/me");
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ avatarKey: null });
  });

  test.describe("autenticado (cliente)", () => {
    test("API ME (auth)", async ({ browser }) => {
      test.skip(!CLIENT_EMAIL || !CLIENT_PASSWORD, "E2E_CLIENT_EMAIL/E2E_CLIENT_PASSWORD no definidos");
      const req = await loginRequest(browser, "/login", CLIENT_EMAIL!, CLIENT_PASSWORD!);
      const res = await req.get("/api/me");
      expect(res.status()).toBe(200);
      expect(await res.json()).toHaveProperty("avatarKey");
    });
  });
});

test.describe("14. API — Públicas", () => {
  test("API AVATAR", async ({ request }) => {
    const noKey = await request.get("/api/avatar");
    expect(noKey.status()).toBe(400);

    // Bucket privado (DNI): nunca se sirve.
    const priv = await request.get("/api/avatar?key=dni-docs/e2e/front.jpg", { maxRedirects: 0 });
    expect(priv.status()).toBe(403);

    // Bucket público: redirect 307 a la URL pública de storage.
    const pub = await request.get("/api/avatar?key=profesionales/avatars/e2e/x.jpg", { maxRedirects: 0 });
    expect(pub.status()).toBe(307);
    expect(pub.headers()["location"]).toContain("profesionales/avatars/e2e/x.jpg");
  });

  test("API LISTAR CATEGORÍAS", async ({ request }) => {
    const res = await request.get("/api/categorias");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
    for (const c of body) {
      expect(c).toHaveProperty("id");
      expect(c).toHaveProperty("name");
      expect(c).toHaveProperty("slug");
    }
  });

  test("API LISTAR SUBCATEGORÍAS", async ({ request }) => {
    const res = await request.get("/api/subcategorias");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
    for (const s of body) {
      expect(s).toHaveProperty("id");
      expect(s).toHaveProperty("name");
    }
  });

  test("API CHATBOT", async ({ request }) => {
    // Formato inválido: 400 antes de llamar a OpenRouter (API paga). Nunca se envía un payload válido.
    const res = await request.post("/api/chatbot", { data: {} });
    expect([400, 429]).toContain(res.status());

    const onlySystem = await request.post("/api/chatbot", {
      data: { messages: [{ role: "system", content: "x" }] },
    });
    expect([400, 429]).toContain(onlySystem.status());
  });

  test("API BÚSQUEDA IA", async ({ request }) => {
    // Sin text: 400 antes de prisma y de OpenRouter (API paga).
    const res = await request.post("/api/search/ai", { data: {} });
    expect([400, 429]).toContain(res.status());
    if (res.status() === 400) expect((await res.json()).error).toBe("Invalid text");
  });

  test("API PROFESIONALES CERCANOS", async ({ request }) => {
    const empty = await request.get("/api/explore/nearby");
    expect(empty.status()).toBe(200);
    expect(await empty.json()).toEqual([]);

    const res = await request.get("/api/explore/nearby?city=Buenos%20Aires");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeLessThanOrEqual(6);
    for (const p of body) {
      expect(p).toHaveProperty("slug");
      expect(p).toHaveProperty("name");
      expect(p).toHaveProperty("rating");
    }
  });

  test("API DISPONIBILIDAD PROFESIONAL", async ({ request }) => {
    const bad = await request.get("/api/profesional/e2e-inexistente/disponibilidad?date=nope");
    expect(bad.status()).toBe(400);

    const badDuration = await request.get(
      "/api/profesional/e2e-inexistente/disponibilidad?date=2099-01-01&durationMin=0",
    );
    expect(badDuration.status()).toBe(400);

    // Fecha pasada: responde sin slots.
    const past = await request.get("/api/profesional/e2e-inexistente/disponibilidad?date=2000-01-01");
    expect(past.status()).toBe(200);
    expect(await past.json()).toEqual({ slots: [] });
  });

  test("API DISPONIBILIDAD MES", async ({ request }) => {
    const bad = await request.get("/api/profesional/e2e-inexistente/disponibilidad/mes?month=2026");
    expect(bad.status()).toBe(400);

    const res = await request.get("/api/profesional/e2e-inexistente/disponibilidad/mes?month=2000-01");
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ dates: [] });
  });
});
