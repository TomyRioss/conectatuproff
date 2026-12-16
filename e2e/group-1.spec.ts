import { test, expect, type Page, type APIRequestContext } from '@playwright/test';

// FEATURE-MAP lines 5-35. Read-only checks; mutations only without auth (expect rejection).

const LOGIN_RE = /\/(login|profesional\/login|owner\/login|register|pendiente)/;
const REJECT = [301, 302, 303, 307, 308, 400, 401, 403, 404, 405];

async function expectPublicPage(page: Page, path: string) {
  const res = await page.goto(path);
  expect(res, `no response for ${path}`).not.toBeNull();
  expect(res!.status()).toBeLessThan(500);
  await expect(page.locator('body')).toBeVisible();
}

async function expectProtected(page: Page, path: string) {
  const res = await page.goto(path);
  const status = res?.status() ?? 0;
  const redirected = LOGIN_RE.test(new URL(page.url()).pathname) && new URL(page.url()).pathname !== path;
  expect(redirected || [401, 403].includes(status), `${path} -> ${page.url()} (${status})`).toBeTruthy();
}

async function expectApiRejected(request: APIRequestContext, method: 'get' | 'post' | 'put' | 'patch' | 'delete', url: string, data?: unknown) {
  const res = await request[method](url, { maxRedirects: 0, data, failOnStatusCode: false });
  expect(REJECT, `${method.toUpperCase()} ${url} -> ${res.status()}`).toContain(res.status());
}

async function expectFormFields(page: Page) {
  await expect(page.locator('form, input').first()).toBeVisible();
}

test.describe('Group 1 - publico', () => {
  test('VER HOME', async ({ page }) => {
    await expectPublicPage(page, '/');
  });

  test('BUSCAR PROFESIONALES - buscador visible', async ({ page }) => {
    await expectPublicPage(page, '/');
    const search = page.getByPlaceholder('¿Qué servicio buscás?');
    await expect(search).toBeVisible();
    await search.fill('psicologo');
  });

  for (const path of ['/login', '/profesional/login', '/owner/login']) {
    test(`LOGIN formulario ${path}`, async ({ page }) => {
      await expectPublicPage(page, path);
      await expect(page.locator('input[type="password"]').first()).toBeVisible();
    });
  }

  test('LOGIN CLIENTE con credenciales de prueba', async ({ page }) => {
    const email = process.env.E2E_CLIENT_EMAIL;
    const password = process.env.E2E_CLIENT_PASSWORD;
    test.skip(!email || !password, 'E2E_CLIENT_EMAIL / E2E_CLIENT_PASSWORD no definidas');
    await page.goto('/login');
    await page.locator('input[type="email"], input[name="email"]').first().fill(email!);
    await page.locator('input[type="password"]').first().fill(password!);
    await page.locator('button[type="submit"]').first().click();
    await expect(page).not.toHaveURL(/\/login$/, { timeout: 15000 });
  });

  test('VER CUENTA PENDIENTE', async ({ page }) => {
    const res = await page.goto('/pendiente');
    expect(res!.status()).toBeLessThan(500);
  });

  test('ELEGIR TIPO DE REGISTRO', async ({ page }) => {
    await expectPublicPage(page, '/register');
    await expect(page.locator('a, button').first()).toBeVisible();
  });

  for (const path of ['/register/cliente', '/register/profesional', '/profesional/register']) {
    test(`REGISTRAR formulario ${path}`, async ({ page }) => {
      await expectPublicPage(page, path);
      await expectFormFields(page);
    });
  }

  test('COMPLETAR REGISTRO', async ({ page }) => {
    const res = await page.goto('/register/completar');
    expect(res!.status()).toBeLessThan(500);
  });

  test('VERIFICAR USERNAME DISPONIBLE (API)', async ({ request }) => {
    const res = await request.get('/api/register/check-username?username=e2e_probe_' + Date.now(), { failOnStatusCode: false });
    expect(res.status()).toBeLessThan(500);
  });
});

test.describe('Group 1 - rutas protegidas sin sesion', () => {
  const protectedPages: [string, string][] = [
    ['ONBOARDING PROFESIONAL', '/profesional/onboarding'],
    ['VER MENSAJES CLIENTE', '/cliente/mensajes'],
    ['CHAT CLIENTE', '/cliente/mensajes/e2e-fake-id'],
    ['EDITAR PERFIL CLIENTE', '/cliente/perfil'],
    ['VER TURNOS CLIENTE', '/cliente/turnos'],
    ['CONFIGURACION CUENTA', '/configuracion'],
    ['VER AGENDA PROFESIONAL', '/profesional/agenda'],
    ['VER PERFIL PROFESIONAL (DASHBOARD)', '/profesional/dashboard/perfil/e2e-fake-user'],
    ['VER MENSAJES PROFESIONAL', '/profesional/mensajes'],
    ['CHAT PROFESIONAL', '/profesional/mensajes/e2e-fake-id'],
  ];
  for (const [name, path] of protectedPages) {
    test(`${name} requiere auth`, async ({ page }) => {
      await expectProtected(page, path);
    });
  }
});

test.describe('Group 1 - API mutaciones rechazadas sin sesion', () => {
  test('ONBOARDING PROFESIONAL API', async ({ request }) => {
    await expectApiRejected(request, 'post', '/api/profesional/onboarding', {});
  });
  test('CHAT (enviar mensaje) API', async ({ request }) => {
    await expectApiRejected(request, 'post', '/api/mensajes', {});
  });
  test('SUBIR AVATAR CLIENTE API', async ({ request }) => {
    await expectApiRejected(request, 'post', '/api/cliente/upload-avatar', {});
  });
  test('CAMBIAR PASSWORD API', async ({ request }) => {
    await expectApiRejected(request, 'post', '/api/configuracion/password', {});
  });
  test('SUBIR DNI API', async ({ request }) => {
    await expectApiRejected(request, 'post', '/api/configuracion/dni', {});
  });
  test('BLOQUEAR HORARIO API', async ({ request }) => {
    await expectApiRejected(request, 'post', '/api/profesional/agenda/bloqueo', {});
  });
  test('GESTIONAR TURNO API', async ({ request }) => {
    await expectApiRejected(request, 'patch', '/api/profesional/agenda/turno/e2e-fake-id', { estado: 'ACEPTADO' });
  });
  test('EDITAR DISPONIBILIDAD API', async ({ request }) => {
    await expectApiRejected(request, 'put', '/api/profesional/disponibilidad', {});
  });
  test('CONECTAR GOOGLE CALENDAR API', async ({ request }) => {
    await expectApiRejected(request, 'get', '/api/profesional/google-calendar/connect');
  });
  test('SINCRONIZAR GOOGLE CALENDAR API', async ({ request }) => {
    await expectApiRejected(request, 'post', '/api/profesional/google-calendar/sync', {});
  });
  test('DESCONECTAR GOOGLE CALENDAR API', async ({ request }) => {
    await expectApiRejected(request, 'post', '/api/profesional/google-calendar/disconnect', {});
  });
});
