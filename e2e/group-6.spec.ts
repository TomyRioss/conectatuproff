import { test, expect, type APIRequestContext } from '@playwright/test';

// FEATURE-MAP.md lineas 160-190. Sin auth: solo se verifica rechazo; nunca se muta data real.
const REJECT = [301, 302, 303, 307, 308, 400, 401, 403, 404, 405, 422];
const FAKE_ID = '00000000-0000-0000-0000-000000000000';

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

async function call(request: APIRequestContext, method: Method, url: string, data?: unknown) {
  return request.fetch(url, {
    method,
    data: method === 'GET' ? undefined : (data ?? {}),
    maxRedirects: 0,
    failOnStatusCode: false,
  });
}

const protectedRows: Array<[Method, string]> = [
  ['GET', `/api/profesional/paquetes/${FAKE_ID}`],
  ['PATCH', `/api/profesional/paquetes/${FAKE_ID}`],
  ['DELETE', `/api/profesional/paquetes/${FAKE_ID}`],
  ['GET', '/api/profesional/paquetes'],
  ['POST', '/api/profesional/paquetes'],
  ['PATCH', '/api/profesional/perfil'],
  ['POST', '/api/profesional/plan/subscribe'],
  ['PATCH', `/api/profesional/portfolio/${FAKE_ID}`],
  ['DELETE', `/api/profesional/portfolio/${FAKE_ID}`],
  ['GET', '/api/profesional/portfolio'],
  ['POST', '/api/profesional/portfolio'],
  ['POST', '/api/profesional/portfolio/upload-image'],
  ['PATCH', `/api/profesional/servicios/${FAKE_ID}`],
  ['DELETE', `/api/profesional/servicios/${FAKE_ID}`],
  ['GET', '/api/profesional/servicios'],
  ['POST', '/api/profesional/servicios'],
  ['POST', '/api/profesional/servicios/upload-image'],
  ['POST', '/api/profesional/servicios/upload-media'],
  ['GET', '/api/profesional/status'],
  ['POST', '/api/profesional/upload-avatar'],
  ['POST', '/api/profesional/video'],
  ['PUT', '/api/profesional/video'],
  ['DELETE', '/api/profesional/video'],
  ['POST', '/api/register/completar'],
  ['POST', '/api/resenas'],
  ['POST', '/api/subcategorias/solicitar'],
];

test.describe('group-6: API profesional protegida (sin auth)', () => {
  for (const [method, url] of protectedRows) {
    test(`${method} ${url} rechaza sin sesion`, async ({ request }) => {
      const res = await call(request, method, url);
      expect(REJECT).toContain(res.status());
    });
  }
});

test.describe('group-6: API register / publicas', () => {
  test('GET /api/register/check-username responde sin error de servidor', async ({ request }) => {
    const res = await call(request, 'GET', '/api/register/check-username?username=e2e_probe_zz_unlikely');
    expect(res.status()).toBeLessThan(500);
    if (res.ok()) expect(res.headers()['content-type'] ?? '').toContain('json');
  });

  test('GET /api/register/check-username sin parametro no falla con 5xx', async ({ request }) => {
    const res = await call(request, 'GET', '/api/register/check-username');
    expect(res.status()).toBeLessThan(500);
  });

  test('POST /api/register/cliente con body vacio es rechazado', async ({ request }) => {
    const res = await call(request, 'POST', '/api/register/cliente', {});
    expect([...REJECT, 409, 429]).toContain(res.status());
  });

  test('POST /api/register/profesional con body vacio es rechazado', async ({ request }) => {
    const res = await call(request, 'POST', '/api/register/profesional', {});
    expect([...REJECT, 409, 429]).toContain(res.status());
  });

  test('POST /api/search/ai con body vacio no da 5xx', async ({ request }) => {
    const res = await call(request, 'POST', '/api/search/ai', {});
    expect(res.status()).toBeLessThan(500);
  });

  test('GET /api/subcategorias responde JSON', async ({ request }) => {
    const res = await call(request, 'GET', '/api/subcategorias');
    expect(res.status()).toBeLessThan(500);
    if (res.ok()) expect(res.headers()['content-type'] ?? '').toContain('json');
  });
});

test.describe('group-6: con sesion profesional (opcional)', () => {
  const email = process.env.E2E_PRO_EMAIL;
  const password = process.env.E2E_PRO_PASSWORD;
  test.skip(!email || !password, 'E2E_PRO_EMAIL / E2E_PRO_PASSWORD no definidos');

  test('GET endpoints profesional responden autenticado', async ({ page }) => {
    await page.goto('/profesional/login');
    await page.getByLabel(/email|correo/i).first().fill(email!);
    await page.getByLabel(/contrase/i).first().fill(password!);
    await page.getByRole('button', { name: /ingresar|iniciar|entrar|login/i }).first().click();
    await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 20000 });
    for (const url of ['/api/profesional/paquetes', '/api/profesional/portfolio', '/api/profesional/servicios', '/api/profesional/status']) {
      const res = await page.request.get(url, { failOnStatusCode: false });
      expect(res.status(), url).toBeLessThan(400);
    }
  });
});
