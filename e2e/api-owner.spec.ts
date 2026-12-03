/**
 * FEATURE-MAP §18 — API Owner.
 *
 * Variables de entorno (credenciales en CREDENTIALS.md, no hardcodear):
 *   E2E_OWNER_EMAIL     email de una cuenta con rol OWNER o SUPER_ADMIN
 *   E2E_OWNER_PASSWORD  contraseña de esa cuenta
 * Sin ellas solo corren las verificaciones sin sesión; la lectura autenticada se omite.
 *
 * Todas las rutas /api/owner/* llaman requireOwner() (lib/owner-auth.ts) como primera
 * instrucción, antes de leer el body o tocar la DB. Sin sesión → 401 { error: "Unauthorized" }.
 * Las requests de mutación se envían SOLO sin sesión (rechazadas antes de cualquier escritura).
 * Nunca se envía POST/PUT/PATCH/DELETE autenticado.
 */
import { test, expect, type APIRequestContext, type Page } from '@playwright/test';

const OWNER_EMAIL = process.env.E2E_OWNER_EMAIL;
const OWNER_PASSWORD = process.env.E2E_OWNER_PASSWORD;
const HAS_CREDS = Boolean(OWNER_EMAIL && OWNER_PASSWORD);

const FAKE_ID = 'e2e-nonexistent-id';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

async function expectUnauthorized(request: APIRequestContext, method: Method, url: string) {
  const res = await request.fetch(url, {
    method,
    maxRedirects: 0,
    ...(method === 'GET' ? {} : { data: { id: FAKE_ID, name: 'e2e', action: 'approve', status: 'REJECTED' } }),
  });
  expect(res.status(), `${method} ${url}`).toBe(401);
  expect(await res.json()).toEqual({ error: 'Unauthorized' });
}

async function loginOwner(page: Page) {
  await page.goto('/owner/login');
  await page.getByLabel('Email', { exact: true }).fill(OWNER_EMAIL!);
  await page.getByLabel('Contraseña', { exact: true }).fill(OWNER_PASSWORD!);
  await page.getByRole('button', { name: 'Ingresar al panel' }).click();
  await page.waitForURL(/\/owner\/dashboard/);
}

async function expectOwnerRead(page: Page, url: string) {
  await loginOwner(page);
  const res = await page.request.get(url);
  expect(res.status(), `GET ${url} con sesión owner`).toBe(200);
  return res.json();
}

test.describe('API — Owner', () => {
  // ---------- GET (lectura): sin sesión 401 + con sesión 200 ----------
  const reads: Array<[string, string, 'array' | 'object']> = [
    ['API LISTAR CATEGORÍAS OWNER (auth)', '/api/owner/categorias', 'array'],
    ['API DASHBOARD OWNER (auth)', '/api/owner/dashboard', 'object'],
    ['API DASHBOARD AGENDA (auth)', '/api/owner/dashboard/agenda', 'object'],
    ['API DASHBOARD CATÁLOGO (auth)', '/api/owner/dashboard/catalogo', 'object'],
    ['API DASHBOARD CLIENTES (auth)', '/api/owner/dashboard/clientes', 'object'],
    ['API DASHBOARD CONVERSACIONES (auth)', '/api/owner/dashboard/conversaciones', 'object'],
    ['API DASHBOARD INGRESOS (auth)', '/api/owner/dashboard/ingresos', 'object'],
    ['API DASHBOARD PROFESIONALES (auth)', '/api/owner/dashboard/profesionales', 'object'],
    ['API LISTAR DOCUMENTACIÓN (auth)', '/api/owner/documentacion', 'array'],
    ['API LISTAR PETICIONES (auth)', '/api/owner/peticiones', 'array'],
    ['API LISTAR PROFESIONALES OWNER (auth)', '/api/owner/profesionales', 'array'],
    ['API LISTAR USUARIOS (auth)', '/api/owner/usuarios?role=CLIENT&status=active', 'array'],
  ];

  for (const [feature, url, shape] of reads) {
    test(feature, async ({ request, page }) => {
      await expectUnauthorized(request, 'GET', url);

      test.skip(!HAS_CREDS, 'E2E_OWNER_EMAIL / E2E_OWNER_PASSWORD no definidos (lectura autenticada omitida)');
      const body = await expectOwnerRead(page, url);
      if (shape === 'array') expect(Array.isArray(body)).toBe(true);
      else {
        expect(typeof body).toBe('object');
        expect(body).not.toBeNull();
        expect(body).not.toHaveProperty('error');
      }
    });
  }

  test('API URL SUBIDA OWNER (auth)', async ({ request, page }) => {
    const url = '/api/owner/upload-url?contentType=image/png&prefix=e2e';
    await expectUnauthorized(request, 'GET', url);

    test.skip(!HAS_CREDS, 'E2E_OWNER_EMAIL / E2E_OWNER_PASSWORD no definidos (lectura autenticada omitida)');
    // Solo genera URL prefirmada; no se sube nada ni se escribe en DB.
    const body = await expectOwnerRead(page, url);
    expect(body).toHaveProperty('uploadUrl');
    expect(body).toHaveProperty('publicUrl');
    expect(body.key).toMatch(/^e2e\/.+\.png$/);
  });

  // ---------- Mutaciones: solo sin sesión (401 antes de cualquier escritura) ----------
  test('API CREAR CATEGORÍA (auth) (mutación)', async ({ request }) => {
    await expectUnauthorized(request, 'POST', '/api/owner/categorias');
  });

  test('API EDITAR/BORRAR CATEGORÍA (auth) (mutación)', async ({ request }) => {
    await expectUnauthorized(request, 'PUT', `/api/owner/categorias/${FAKE_ID}`);
    await expectUnauthorized(request, 'DELETE', `/api/owner/categorias/${FAKE_ID}`);
  });

  test('API CREAR SUBCATEGORÍA (auth) (mutación)', async ({ request }) => {
    await expectUnauthorized(request, 'POST', `/api/owner/categorias/${FAKE_ID}/subcategorias`);
  });

  test('API EDITAR/BORRAR SUBCATEGORÍA (auth) (mutación)', async ({ request }) => {
    const url = `/api/owner/categorias/${FAKE_ID}/subcategorias/${FAKE_ID}`;
    await expectUnauthorized(request, 'PUT', url);
    await expectUnauthorized(request, 'DELETE', url);
  });

  test('API REVISAR DOCUMENTACIÓN (auth) (mutación)', async ({ request }) => {
    await expectUnauthorized(request, 'PATCH', `/api/owner/documentacion/${FAKE_ID}`);
  });

  test('API RESOLVER PETICIÓN (auth) (mutación)', async ({ request }) => {
    await expectUnauthorized(request, 'PATCH', '/api/owner/peticiones');
  });

  test('API APROBAR/RECHAZAR PROFESIONAL (auth) (mutación)', async ({ request }) => {
    await expectUnauthorized(request, 'PATCH', `/api/owner/profesionales/${FAKE_ID}`);
  });

  test('API EDITAR/ELIMINAR USUARIO (auth) (mutación)', async ({ request }) => {
    await expectUnauthorized(request, 'PATCH', '/api/owner/usuarios');
    await expectUnauthorized(request, 'DELETE', '/api/owner/usuarios');
  });
});
