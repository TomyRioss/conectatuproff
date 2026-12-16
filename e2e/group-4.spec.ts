import { test, expect, type APIRequestContext } from "@playwright/test";

// FEATURE-MAP.md lineas 98-128. Solo verificaciones sin auth: no muta datos.
const REJECT = [301, 302, 303, 307, 308, 400, 401, 403, 404, 405];
const FAKE = "00000000-0000-0000-0000-000000000000";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

async function call(request: APIRequestContext, method: Method, url: string) {
  const opts = { maxRedirects: 0, failOnStatusCode: false, data: method === "GET" || method === "DELETE" ? undefined : {} };
  switch (method) {
    case "GET": return request.get(url, opts);
    case "POST": return request.post(url, opts);
    case "PUT": return request.put(url, opts);
    case "PATCH": return request.patch(url, opts);
    case "DELETE": return request.delete(url, opts);
  }
}

const protectedRows: [number, Method, string][] = [
  [98, "GET", "/api/configuracion/upload-url"],
  [101, "POST", `/api/favoritos/profesional/${FAKE}`],
  [102, "DELETE", `/api/favoritos/profesional/${FAKE}`],
  [103, "GET", "/api/favoritos"],
  [105, "GET", `/api/mensajes/${FAKE}`],
  [106, "POST", `/api/mensajes/${FAKE}`],
  [107, "PATCH", `/api/mensajes/${FAKE}`],
  [108, "GET", "/api/mensajes"],
  [109, "POST", "/api/mensajes"],
  [110, "GET", "/api/notificaciones"],
  [111, "PATCH", "/api/notificaciones"],
  [112, "PUT", `/api/owner/categorias/${FAKE}`],
  [113, "DELETE", `/api/owner/categorias/${FAKE}`],
  [114, "PUT", `/api/owner/categorias/${FAKE}/subcategorias/${FAKE}`],
  [115, "DELETE", `/api/owner/categorias/${FAKE}/subcategorias/${FAKE}`],
  [116, "POST", `/api/owner/categorias/${FAKE}/subcategorias`],
  [117, "GET", "/api/owner/categorias"],
  [118, "POST", "/api/owner/categorias"],
  [119, "GET", "/api/owner/dashboard/agenda"],
  [120, "GET", "/api/owner/dashboard/catalogo"],
  [121, "GET", "/api/owner/dashboard/clientes"],
  [122, "GET", "/api/owner/dashboard/conversaciones"],
  [123, "GET", "/api/owner/dashboard/ingresos"],
  [124, "GET", "/api/owner/dashboard/profesionales"],
  [125, "GET", "/api/owner/dashboard"],
  [126, "PATCH", `/api/owner/documentacion/${FAKE}`],
  [127, "GET", "/api/owner/documentacion"],
  [128, "GET", "/api/owner/peticiones"],
];

test.describe("group-4: API sin auth rechaza acceso", () => {
  for (const [line, method, url] of protectedRows) {
    test(`L${line} ${method} ${url} rechaza sin sesion`, async ({ request }) => {
      const res = await call(request, method, url);
      expect(REJECT).toContain(res.status());
      expect(res.status()).toBeLessThan(500);
    });
  }
});

test.describe("group-4: API publica", () => {
  test("L99 GET /api/explore/nearby responde sin error de servidor", async ({ request }) => {
    const res = await request.get("/api/explore/nearby?lat=-34.6037&lng=-58.3816", { failOnStatusCode: false });
    expect(res.status()).toBeLessThan(500);
    if (res.ok()) {
      expect(res.headers()["content-type"] ?? "").toContain("json");
    }
  });

  test("L99 GET /api/explore/nearby sin parametros no rompe", async ({ request }) => {
    const res = await request.get("/api/explore/nearby", { failOnStatusCode: false });
    expect(res.status()).toBeLessThan(500);
  });
});

test.describe("group-4: con sesion (opcional)", () => {
  const cookie = process.env.E2E_SESSION_COOKIE;
  test.skip(!cookie, "E2E_SESSION_COOKIE no definido");

  test("L104 GET /api/me con sesion devuelve 200", async ({ request }) => {
    const res = await request.get("/api/me", { headers: { cookie: cookie! }, failOnStatusCode: false });
    expect(res.status()).toBe(200);
  });

  test("L103/L108/L110 GET listados con sesion no fallan", async ({ request }) => {
    for (const url of ["/api/favoritos", "/api/mensajes", "/api/notificaciones"]) {
      const res = await request.get(url, { headers: { cookie: cookie! }, failOnStatusCode: false });
      expect(res.status(), url).toBeLessThan(500);
    }
  });
});

// /api/me and GET favorito status are public by design: they return empty data without a session.
test.describe("group-4: API publica sin datos privados", () => {
  test("L100 GET /api/favoritos/profesional/:id devuelve favorited=false sin sesion", async ({ request }) => {
    const res = await request.get(`/api/favoritos/profesional/${FAKE}`);
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ favorited: false });
  });
  test("L104 GET /api/me devuelve avatarKey=null sin sesion", async ({ request }) => {
    const res = await request.get("/api/me");
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ avatarKey: null });
  });
});
