import { test, expect, type Browser, type APIRequestContext, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

// Secciones 15 (Cliente, citas, favoritos, mensajes), 16 (Configuración) y
// 17 (Profesional) de docs/FEATURE-MAP.md.
// Regla: nunca se envía un POST/PUT/PATCH/DELETE autenticado. Las mutaciones solo
// se prueban SIN sesión: el código valida la sesión antes de cualquier escritura.

const CLIENT_EMAIL = process.env.E2E_CLIENT_EMAIL;
const CLIENT_PASSWORD = process.env.E2E_CLIENT_PASSWORD;
const PRO_EMAIL = process.env.E2E_PRO_EMAIL;
const PRO_PASSWORD = process.env.E2E_PRO_PASSWORD;

const FAKE_ID = randomUUID();

type Method = "get" | "post" | "put" | "patch" | "delete";

async function expectUnauthorized(request: APIRequestContext, method: Method, url: string) {
  const res = await request[method](url, { maxRedirects: 0 });
  expect([401, 403], `${method.toUpperCase()} ${url} sin sesión`).toContain(res.status());
}

async function login(browser: Browser, path: string, email: string, password: string): Promise<Page> {
  const page = await browser.newPage();
  await page.goto(path);
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').first().fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.endsWith("/login"), { timeout: 20_000 });
  return page;
}

// ---------------------------------------------------------------------------
// 15. API — Cliente, citas, favoritos, mensajes
// ---------------------------------------------------------------------------
test.describe("15. API — Cliente, citas, favoritos, mensajes", () => {
  test("API LISTAR CITAS (auth)", async ({ request }) => {
    await expectUnauthorized(request, "get", "/api/citas");
  });

  test("API CREAR CITA (auth) (mutación)", async ({ request }) => {
    await expectUnauthorized(request, "post", "/api/citas");
  });

  test("API ACTUALIZAR/CANCELAR CITA (auth) (mutación)", async ({ request }) => {
    await expectUnauthorized(request, "patch", `/api/citas/${FAKE_ID}`);
  });

  test("API DNI FRENTE CITA (auth)", async ({ request }) => {
    await expectUnauthorized(request, "get", `/api/citas/${FAKE_ID}/dni-frente`);
  });

  test("API EDITAR PERFIL CLIENTE (auth) (mutación)", async ({ request }) => {
    await expectUnauthorized(request, "patch", "/api/cliente/perfil");
  });

  test("API SUBIR AVATAR CLIENTE (auth) (mutación)", async ({ request }) => {
    await expectUnauthorized(request, "post", "/api/cliente/upload-avatar");
  });

  test("API URL SUBIDA CLIENTE (auth)", async ({ request }) => {
    await expectUnauthorized(request, "get", "/api/cliente/upload-url");
  });

  test("API VERIFICACIÓN RESERVA (auth) (mutación)", async ({ request }) => {
    await expectUnauthorized(request, "post", "/api/cliente/verificacion-reserva");
  });

  test("API CREAR RESEÑA (auth) (mutación)", async ({ request }) => {
    await expectUnauthorized(request, "post", "/api/resenas");
  });

  test("API LISTAR FAVORITOS (auth)", async ({ request }) => {
    await expectUnauthorized(request, "get", "/api/favoritos");
  });

  test("API ESTADO FAVORITO (auth)", async ({ request }) => {
    // Sin sesión el endpoint responde 200 { favorited: false } sin consultar la DB.
    const res = await request.get(`/api/favoritos/profesional/${FAKE_ID}`);
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ favorited: false });
  });

  test("API AGREGAR/QUITAR FAVORITO (auth) (mutación)", async ({ request }) => {
    await expectUnauthorized(request, "post", `/api/favoritos/profesional/${FAKE_ID}`);
    await expectUnauthorized(request, "delete", `/api/favoritos/profesional/${FAKE_ID}`);
  });

  test("API LISTAR CONVERSACIONES (auth)", async ({ request }) => {
    await expectUnauthorized(request, "get", "/api/mensajes");
  });

  test("API CREAR CONVERSACIÓN (auth) (mutación)", async ({ request }) => {
    await expectUnauthorized(request, "post", "/api/mensajes");
  });

  test("API LEER CONVERSACIÓN (auth)", async ({ request }) => {
    await expectUnauthorized(request, "get", `/api/mensajes/${FAKE_ID}`);
  });

  test("API ENVIAR/MARCAR MENSAJE (auth) (mutación)", async ({ request }) => {
    await expectUnauthorized(request, "post", `/api/mensajes/${FAKE_ID}`);
    await expectUnauthorized(request, "patch", `/api/mensajes/${FAKE_ID}`);
  });

  test("API LISTAR NOTIFICACIONES (auth)", async ({ request }) => {
    await expectUnauthorized(request, "get", "/api/notificaciones");
  });

  test("API MARCAR NOTIFICACIONES (auth) (mutación)", async ({ request }) => {
    await expectUnauthorized(request, "patch", "/api/notificaciones");
  });

  test("API SOLICITAR SUBCATEGORÍA (auth) (mutación)", async ({ request }) => {
    await expectUnauthorized(request, "post", "/api/subcategorias/solicitar");
  });

  test.describe("autenticado (cliente)", () => {
    test.describe.configure({ mode: "serial" });
    let page: Page;

    test.beforeAll(async ({ browser }) => {
      if (!CLIENT_EMAIL || !CLIENT_PASSWORD) return;
      page = await login(browser, "/login", CLIENT_EMAIL, CLIENT_PASSWORD);
    });
    test.afterAll(async () => {
      await page?.close();
    });
    test.beforeEach(() => {
      test.skip(!CLIENT_EMAIL || !CLIENT_PASSWORD, "E2E_CLIENT_EMAIL/E2E_CLIENT_PASSWORD no definidos");
    });

    test("API LISTAR CITAS (auth)", async () => {
      const res = await page.request.get("/api/citas");
      expect(res.status()).toBe(200);
      expect(Array.isArray((await res.json()).appointments)).toBe(true);
    });

    test("API LISTAR FAVORITOS (auth)", async () => {
      const res = await page.request.get("/api/favoritos");
      expect(res.status()).toBe(200);
      expect(Array.isArray(await res.json())).toBe(true);
    });

    test("API ESTADO FAVORITO (auth)", async () => {
      const bad = await page.request.get(`/api/favoritos/invalido/${FAKE_ID}`);
      expect(bad.status()).toBe(400);
      const res = await page.request.get(`/api/favoritos/profesional/${FAKE_ID}`);
      expect(res.status()).toBe(200);
      expect(await res.json()).toEqual({ favorited: false });
    });

    test("API LISTAR CONVERSACIONES (auth)", async () => {
      const res = await page.request.get("/api/mensajes");
      expect(res.status()).toBe(200);
      expect(await res.json()).toBeTruthy();
    });

    test("API LEER CONVERSACIÓN (auth)", async () => {
      // Conversación ajena/inexistente: 404 (sin membresía).
      const res = await page.request.get(`/api/mensajes/${FAKE_ID}`);
      expect(res.status()).toBe(404);
    });

    test("API LISTAR NOTIFICACIONES (auth)", async () => {
      const res = await page.request.get("/api/notificaciones");
      expect(res.status()).toBe(200);
      expect(await res.json()).toBeTruthy();
    });

    test("API DNI FRENTE CITA (auth)", async () => {
      // Endpoint solo para PROFESSIONAL: un cliente recibe 401.
      const res = await page.request.get(`/api/citas/${FAKE_ID}/dni-frente`);
      expect(res.status()).toBe(401);
    });

    test("API URL SUBIDA CLIENTE (auth)", async () => {
      // Con sesión genera una URL firmada de Supabase Storage (efecto externo): no se ejecuta.
      test.skip(true, "genera URL firmada en Storage — solo se valida el rechazo sin sesión");
    });
  });
});

// ---------------------------------------------------------------------------
// 16. API — Configuración
// ---------------------------------------------------------------------------
test.describe("16. API — Configuración", () => {
  test("API LEER CONFIGURACIÓN (auth)", async ({ request }) => {
    await expectUnauthorized(request, "get", "/api/configuracion");
  });

  test("API SUBIR DNI (auth) (mutación)", async ({ request }) => {
    await expectUnauthorized(request, "post", "/api/configuracion/dni");
  });

  test("API CAMBIAR CONTRASEÑA (auth) (mutación)", async ({ request }) => {
    await expectUnauthorized(request, "patch", "/api/configuracion/password");
  });

  test("API URL SUBIDA CONFIGURACIÓN (auth)", async ({ request }) => {
    await expectUnauthorized(request, "get", "/api/configuracion/upload-url?side=front");
  });

  test.describe("autenticado (cliente)", () => {
    test.describe.configure({ mode: "serial" });
    let page: Page;

    test.beforeAll(async ({ browser }) => {
      if (!CLIENT_EMAIL || !CLIENT_PASSWORD) return;
      page = await login(browser, "/login", CLIENT_EMAIL, CLIENT_PASSWORD);
    });
    test.afterAll(async () => {
      await page?.close();
    });
    test.beforeEach(() => {
      test.skip(!CLIENT_EMAIL || !CLIENT_PASSWORD, "E2E_CLIENT_EMAIL/E2E_CLIENT_PASSWORD no definidos");
    });

    test("API LEER CONFIGURACIÓN (auth)", async () => {
      const res = await page.request.get("/api/configuracion");
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(typeof body.hasPassword).toBe("boolean");
      expect(body).toHaveProperty("dniStatus");
    });

    test("API URL SUBIDA CONFIGURACIÓN (auth)", async () => {
      // Lado inválido: 400 antes de generar la URL firmada en Storage.
      const res = await page.request.get("/api/configuracion/upload-url?side=invalido");
      expect(res.status()).toBe(400);
    });
  });
});

// ---------------------------------------------------------------------------
// 17. API — Profesional
// ---------------------------------------------------------------------------
test.describe("17. API — Profesional", () => {
  const unauth: Array<[string, Array<[Method, string]>]> = [
    ["API ESTADO PROFESIONAL (auth)", [["get", "/api/profesional/status"]]],
    ["API ONBOARDING LEER (auth)", [["get", "/api/profesional/onboarding"]]],
    ["API ONBOARDING GUARDAR (auth) (mutación)", [["patch", "/api/profesional/onboarding"]]],
    ["API EDITAR PERFIL PROFESIONAL (auth) (mutación)", [["patch", "/api/profesional/perfil"]]],
    ["API SUBIR AVATAR PROFESIONAL (auth) (mutación)", [["post", "/api/profesional/upload-avatar"]]],
    ["API VIDEO INTRO (auth) (mutación)", [["post", "/api/profesional/video"], ["delete", "/api/profesional/video"]]],
    ["API FOTO DNI (auth)", [["get", "/api/profesional/dni-photo?key=dni-docs/e2e/x.jpg"]]],
    ["API SUSCRIBIR PLAN (auth) (mutación)", [["post", "/api/profesional/plan/subscribe"]]],
    ["API LISTAR CERTIFICACIONES (auth)", [["get", "/api/profesional/certificaciones"]]],
    ["API CREAR CERTIFICACIÓN (auth) (mutación)", [["post", "/api/profesional/certificaciones"]]],
    [
      "API EDITAR/BORRAR CERTIFICACIÓN (auth) (mutación)",
      [["patch", `/api/profesional/certificaciones/${FAKE_ID}`], ["delete", `/api/profesional/certificaciones/${FAKE_ID}`]],
    ],
    ["API LISTAR EDUCACIÓN (auth)", [["get", "/api/profesional/educacion"]]],
    ["API CREAR EDUCACIÓN (auth) (mutación)", [["post", "/api/profesional/educacion"]]],
    [
      "API EDITAR/BORRAR EDUCACIÓN (auth) (mutación)",
      [["patch", `/api/profesional/educacion/${FAKE_ID}`], ["delete", `/api/profesional/educacion/${FAKE_ID}`]],
    ],
    ["API LISTAR PORTFOLIO (auth)", [["get", "/api/profesional/portfolio"]]],
    ["API CREAR PORTFOLIO (auth) (mutación)", [["post", "/api/profesional/portfolio"]]],
    [
      "API EDITAR/BORRAR PORTFOLIO (auth) (mutación)",
      [["patch", `/api/profesional/portfolio/${FAKE_ID}`], ["delete", `/api/profesional/portfolio/${FAKE_ID}`]],
    ],
    ["API SUBIR IMAGEN PORTFOLIO (auth) (mutación)", [["post", "/api/profesional/portfolio/upload-image"]]],
    ["API LISTAR SERVICIOS (auth)", [["get", "/api/profesional/servicios"]]],
    ["API CREAR SERVICIO (auth) (mutación)", [["post", "/api/profesional/servicios"]]],
    [
      "API EDITAR/BORRAR SERVICIO (auth) (mutación)",
      [["patch", `/api/profesional/servicios/${FAKE_ID}`], ["delete", `/api/profesional/servicios/${FAKE_ID}`]],
    ],
    ["API SUBIR IMAGEN SERVICIO (auth) (mutación)", [["post", "/api/profesional/servicios/upload-image"]]],
    ["API SUBIR MEDIA SERVICIO (auth) (mutación)", [["post", "/api/profesional/servicios/upload-media"]]],
    ["API LISTAR PAQUETES (auth)", [["get", "/api/profesional/paquetes"]]],
    ["API CREAR PAQUETE (auth) (mutación)", [["post", "/api/profesional/paquetes"]]],
    ["API LEER PAQUETE (auth)", [["get", `/api/profesional/paquetes/${FAKE_ID}`]]],
    [
      "API EDITAR/BORRAR PAQUETE (auth) (mutación)",
      [["patch", `/api/profesional/paquetes/${FAKE_ID}`], ["delete", `/api/profesional/paquetes/${FAKE_ID}`]],
    ],
    ["API LEER AGENDA (auth)", [["get", "/api/profesional/agenda?month=2026-01"]]],
    ["API CITAS AGENDA (auth)", [["get", "/api/profesional/agenda/citas"]]],
    ["API ACTUALIZAR TURNO (auth) (mutación)", [["patch", `/api/profesional/agenda/turno/${FAKE_ID}`]]],
    [
      "API CREAR/BORRAR BLOQUEO (auth) (mutación)",
      [["post", "/api/profesional/agenda/bloqueo"], ["delete", `/api/profesional/agenda/bloqueo?id=${FAKE_ID}`]],
    ],
    ["API LEER DISPONIBILIDAD (auth)", [["get", "/api/profesional/disponibilidad"]]],
    ["API GUARDAR DISPONIBILIDAD (auth) (mutación)", [["put", "/api/profesional/disponibilidad"]]],
    ["API GOOGLE CALENDAR CONNECT (auth)", [["get", "/api/profesional/google-calendar/connect"]]],
    ["API GOOGLE CALENDAR DISCONNECT (auth) (mutación)", [["post", "/api/profesional/google-calendar/disconnect"]]],
    ["API GOOGLE CALENDAR SYNC (auth) (mutación)", [["post", "/api/profesional/google-calendar/sync"]]],
  ];

  for (const [feature, calls] of unauth) {
    test(feature, async ({ request }) => {
      for (const [method, url] of calls) await expectUnauthorized(request, method, url);
    });
  }

  test("API GOOGLE CALENDAR CALLBACK (auth) (mutación)", async ({ request }) => {
    // Sin sesión: redirect a la agenda con google=error, antes de cualquier lectura/escritura.
    const res = await request.get("/api/profesional/google-calendar/callback?code=x&state=y", {
      maxRedirects: 0,
    });
    expect([302, 307]).toContain(res.status());
    expect(res.headers()["location"]).toContain("/profesional/agenda");
    expect(res.headers()["location"]).toContain("google=error");
  });

  test.describe("autenticado (profesional)", () => {
    test.describe.configure({ mode: "serial" });
    let page: Page;

    test.beforeAll(async ({ browser }) => {
      if (!PRO_EMAIL || !PRO_PASSWORD) return;
      page = await login(browser, "/profesional/login", PRO_EMAIL, PRO_PASSWORD);
    });
    test.afterAll(async () => {
      await page?.close();
    });
    test.beforeEach(() => {
      test.skip(!PRO_EMAIL || !PRO_PASSWORD, "E2E_PRO_EMAIL/E2E_PRO_PASSWORD no definidos");
    });

    test("API ESTADO PROFESIONAL (auth)", async () => {
      const res = await page.request.get("/api/profesional/status");
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body).toHaveProperty("state");
      expect(typeof body.isPro).toBe("boolean");
    });

    test("API ONBOARDING LEER (auth)", async () => {
      const res = await page.request.get("/api/profesional/onboarding");
      expect(res.status()).toBe(200);
      expect(await res.json()).toHaveProperty("phone");
    });

    test("API FOTO DNI (auth)", async () => {
      // Solo OWNER/SUPER_ADMIN: un profesional recibe 401.
      const res = await page.request.get("/api/profesional/dni-photo?key=dni-docs/e2e/x.jpg");
      expect(res.status()).toBe(401);
    });

    for (const [feature, url] of [
      ["API LISTAR CERTIFICACIONES (auth)", "/api/profesional/certificaciones"],
      ["API LISTAR EDUCACIÓN (auth)", "/api/profesional/educacion"],
      ["API LISTAR PORTFOLIO (auth)", "/api/profesional/portfolio"],
      ["API LISTAR SERVICIOS (auth)", "/api/profesional/servicios"],
      ["API LISTAR PAQUETES (auth)", "/api/profesional/paquetes"],
    ] as const) {
      test(feature, async () => {
        const res = await page.request.get(url);
        expect(res.status()).toBe(200);
        expect(Array.isArray(await res.json())).toBe(true);
      });
    }

    test("API LEER PAQUETE (auth)", async () => {
      const res = await page.request.get(`/api/profesional/paquetes/${FAKE_ID}`);
      expect(res.status()).toBe(404);
    });

    test("API LEER AGENDA (auth)", async () => {
      // Con month válido el GET sincroniza Google Calendar → escribe BlockedSlot. Solo se prueba
      // la validación (400 antes de cualquier lectura/escritura).
      const res = await page.request.get("/api/profesional/agenda?month=invalido");
      expect(res.status()).toBe(400);
    });

    test("API CITAS AGENDA (auth)", async () => {
      const res = await page.request.get("/api/profesional/agenda/citas");
      expect(res.status()).toBe(200);
      expect(Array.isArray((await res.json()).citas)).toBe(true);
    });

    test("API LEER DISPONIBILIDAD (auth)", async () => {
      const res = await page.request.get("/api/profesional/disponibilidad");
      expect(res.status()).toBe(200);
      expect(await res.json()).toHaveProperty("days");
    });

    test("API GOOGLE CALENDAR CONNECT (auth)", async () => {
      // Solo lee el perfil y redirige al consentimiento OAuth de Google (no se sigue el redirect).
      const res = await page.request.get("/api/profesional/google-calendar/connect", { maxRedirects: 0 });
      expect([302, 307]).toContain(res.status());
      expect(res.headers()["location"]).toContain("accounts.google.com");
    });

    test("API DNI FRENTE CITA (auth)", async () => {
      // Cita inexistente/ajena: 404.
      const res = await page.request.get(`/api/citas/${FAKE_ID}/dni-frente`);
      expect(res.status()).toBe(404);
    });
  });
});
