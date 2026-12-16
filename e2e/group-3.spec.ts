import { test, expect, type Page } from '@playwright/test';

const FAKE = 'e2e-no-existe-xyz';
const AUTH_STATUS = [401, 403];
const REJECT_STATUS = [400, 401, 403, 405];

async function expectPageOk(page: Page, path: string) {
  const res = await page.goto(path);
  expect(res, `sin respuesta en ${path}`).not.toBeNull();
  expect(res!.status()).toBeLessThan(500);
}

async function expectProtected(page: Page, path: string) {
  const res = await page.goto(path);
  const status = res?.status() ?? 0;
  const url = page.url();
  const redirected = /login|signin|auth/i.test(url) && !url.endsWith(path);
  expect(redirected || AUTH_STATUS.includes(status) || status === 404,
    `ruta ${path} accesible sin auth (status ${status}, url ${url})`).toBeTruthy();
}

test.describe('Perfil profesional / servicios publicos', () => {
  test('VER EDUCACION responde sin error 5xx', async ({ page }) => {
    await expectPageOk(page, `/perfil/profesional/${FAKE}/education`);
  });

  test('VER DETALLE SERVICIO responde sin error 5xx', async ({ page }) => {
    await expectPageOk(page, `/${FAKE}/servicios/${FAKE}`);
  });
});

test.describe('Owner: rutas protegidas sin sesion', () => {
  const routes = [
    ['OWNER HOME', '/owner'],
    ['OWNER DASHBOARD', '/owner/dashboard'],
    ['OWNER AGENDA', '/owner/dashboard/agenda'],
    ['OWNER CATALOGO', '/owner/dashboard/catalogo'],
    ['OWNER CLIENTES', '/owner/dashboard/clientes'],
    ['OWNER CONVERSACIONES', '/owner/dashboard/conversaciones'],
    ['OWNER INGRESOS', '/owner/dashboard/ingresos'],
    ['OWNER PROFESIONALES', '/owner/dashboard/profesionales'],
    ['OWNER APROBAR PROFESIONAL', '/owner/dashboard/profesionales'],
    ['OWNER GESTIONAR CATEGORIAS', '/owner/categorias'],
    ['OWNER REVISAR DOCUMENTACION', '/owner/documentacion'],
    ['OWNER PETICIONES', '/owner/peticiones'],
    ['OWNER USUARIOS', '/owner/usuarios'],
  ] as const;
  for (const [name, path] of routes) {
    test(`${name} requiere auth`, async ({ page }) => {
      await expectProtected(page, path);
    });
  }
});

test.describe('Owner: con sesion (opcional)', () => {
  const email = process.env.E2E_OWNER_EMAIL;
  const password = process.env.E2E_OWNER_PASSWORD;
  test.skip(!email || !password, 'Faltan E2E_OWNER_EMAIL / E2E_OWNER_PASSWORD');

  test('OWNER DASHBOARD carga con sesion', async ({ page }) => {
    await page.goto('/owner');
    const emailInput = page.locator('input[type="email"], input[name="email"]').first();
    if (await emailInput.isVisible().catch(() => false)) {
      await emailInput.fill(email!);
      await page.locator('input[type="password"]').first().fill(password!);
      await page.locator('button[type="submit"]').first().click();
      await page.waitForLoadState('networkidle');
    }
    await expectPageOk(page, '/owner/dashboard');
    expect(page.url()).toContain('/owner');
  });
});

test.describe('API endpoints', () => {
  test('GET auth/[...nextauth] session responde', async ({ request }) => {
    const res = await request.get('/api/auth/session');
    expect(res.status()).toBeLessThan(500);
  });

  test('GET auth/[...nextauth] providers responde', async ({ request }) => {
    const res = await request.get('/api/auth/providers');
    expect(res.status()).toBeLessThan(500);
  });

  test('POST auth/[...nextauth] sin CSRF es rechazado', async ({ request }) => {
    const res = await request.post('/api/auth/callback/credentials', {
      form: { email: 'nobody@example.invalid', password: 'x' },
      maxRedirects: 0,
    });
    const status = res.status();
    // NextAuth redirige (302) a error o devuelve 4xx; nunca 5xx
    expect(status).toBeLessThan(500);
    if (status === 200) {
      const body = await res.text();
      expect(body).not.toMatch(/"user"\s*:/);
    }
  });

  test('GET avatar sin parametros no rompe', async ({ request }) => {
    const res = await request.get('/api/avatar');
    expect(res.status()).toBeLessThan(500);
  });

  test('GET categorias devuelve JSON', async ({ request }) => {
    const res = await request.get('/api/categorias');
    expect(res.status()).toBeLessThan(500);
    if (res.ok()) {
      expect(res.headers()['content-type'] ?? '').toContain('json');
      await res.json();
    }
  });

  test('POST chatbot con body invalido es rechazado', async ({ request }) => {
    const res = await request.post('/api/chatbot', { data: {} });
    expect(res.status()).toBeLessThan(500);
    expect(res.ok()).toBeFalsy();
  });

  test('GET citas/[id]/dni-frente sin auth es rechazado', async ({ request }) => {
    const res = await request.get(`/api/citas/${FAKE}/dni-frente`, { maxRedirects: 0 });
    expect([...REJECT_STATUS, 302, 307, 404]).toContain(res.status());
  });

  test('PATCH citas/[id] sin auth es rechazado', async ({ request }) => {
    const res = await request.patch(`/api/citas/${FAKE}`, { data: {}, maxRedirects: 0 });
    expect([...REJECT_STATUS, 302, 307, 404]).toContain(res.status());
  });

  test('GET citas sin auth es rechazado', async ({ request }) => {
    const res = await request.get('/api/citas', { maxRedirects: 0 });
    expect([...REJECT_STATUS, 302, 307]).toContain(res.status());
  });

  test('POST citas sin auth es rechazado', async ({ request }) => {
    const res = await request.post('/api/citas', { data: {}, maxRedirects: 0 });
    expect([...REJECT_STATUS, 302, 307]).toContain(res.status());
  });

  test('PATCH cliente/perfil sin auth es rechazado', async ({ request }) => {
    const res = await request.patch('/api/cliente/perfil', { data: {}, maxRedirects: 0 });
    expect([...REJECT_STATUS, 302, 307]).toContain(res.status());
  });

  test('POST cliente/upload-avatar sin auth es rechazado', async ({ request }) => {
    const res = await request.post('/api/cliente/upload-avatar', { data: {}, maxRedirects: 0 });
    expect([...REJECT_STATUS, 302, 307]).toContain(res.status());
  });

  test('GET cliente/upload-url sin auth es rechazado', async ({ request }) => {
    const res = await request.get('/api/cliente/upload-url', { maxRedirects: 0 });
    expect([...REJECT_STATUS, 302, 307]).toContain(res.status());
  });

  test('POST cliente/verificacion-reserva sin auth es rechazado', async ({ request }) => {
    const res = await request.post('/api/cliente/verificacion-reserva', { data: {}, maxRedirects: 0 });
    expect([...REJECT_STATUS, 302, 307]).toContain(res.status());
  });

  test('POST configuracion/dni sin auth es rechazado', async ({ request }) => {
    const res = await request.post('/api/configuracion/dni', { data: {}, maxRedirects: 0 });
    expect([...REJECT_STATUS, 302, 307]).toContain(res.status());
  });

  test('PATCH configuracion/password sin auth es rechazado', async ({ request }) => {
    const res = await request.patch('/api/configuracion/password', { data: {}, maxRedirects: 0 });
    expect([...REJECT_STATUS, 302, 307]).toContain(res.status());
  });

  test('GET configuracion sin auth es rechazado', async ({ request }) => {
    const res = await request.get('/api/configuracion', { maxRedirects: 0 });
    expect([...REJECT_STATUS, 302, 307]).toContain(res.status());
  });
});
