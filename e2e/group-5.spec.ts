import { test, expect, type APIResponse } from '@playwright/test';

// FEATURE-MAP lines 129-159. Requests are unauthenticated: mutations must be rejected.
const FAKE_ID = '00000000-0000-0000-0000-000000000000';
const DENIED = [301, 302, 303, 307, 308, 400, 401, 403, 404, 405];

function expectDenied(res: APIResponse) {
  expect(DENIED, `status ${res.status()}`).toContain(res.status());
}

type Row = { name: string; method: 'GET' | 'PATCH' | 'DELETE' | 'POST' | 'PUT'; url: string };

const protectedRows: Row[] = [
  { name: 'PATCH owner/peticiones', method: 'PATCH', url: '/api/owner/peticiones' },
  { name: 'PATCH owner/profesionales/[id]', method: 'PATCH', url: `/api/owner/profesionales/${FAKE_ID}` },
  { name: 'GET owner/profesionales', method: 'GET', url: '/api/owner/profesionales' },
  { name: 'GET owner/upload-url', method: 'GET', url: '/api/owner/upload-url' },
  { name: 'GET owner/usuarios', method: 'GET', url: '/api/owner/usuarios' },
  { name: 'PATCH owner/usuarios', method: 'PATCH', url: '/api/owner/usuarios' },
  { name: 'DELETE owner/usuarios', method: 'DELETE', url: '/api/owner/usuarios' },
  { name: 'POST profesional/agenda/bloqueo', method: 'POST', url: '/api/profesional/agenda/bloqueo' },
  { name: 'DELETE profesional/agenda/bloqueo', method: 'DELETE', url: '/api/profesional/agenda/bloqueo' },
  { name: 'GET profesional/agenda/citas', method: 'GET', url: '/api/profesional/agenda/citas' },
  { name: 'GET profesional/agenda', method: 'GET', url: '/api/profesional/agenda' },
  { name: 'PATCH profesional/agenda/turno/[id]', method: 'PATCH', url: `/api/profesional/agenda/turno/${FAKE_ID}` },
  { name: 'PATCH profesional/certificaciones/[id]', method: 'PATCH', url: `/api/profesional/certificaciones/${FAKE_ID}` },
  { name: 'DELETE profesional/certificaciones/[id]', method: 'DELETE', url: `/api/profesional/certificaciones/${FAKE_ID}` },
  { name: 'GET profesional/certificaciones', method: 'GET', url: '/api/profesional/certificaciones' },
  { name: 'POST profesional/certificaciones', method: 'POST', url: '/api/profesional/certificaciones' },
  { name: 'GET profesional/disponibilidad', method: 'GET', url: '/api/profesional/disponibilidad' },
  { name: 'PUT profesional/disponibilidad', method: 'PUT', url: '/api/profesional/disponibilidad' },
  { name: 'GET profesional/dni-photo', method: 'GET', url: '/api/profesional/dni-photo' },
  { name: 'PATCH profesional/educacion/[id]', method: 'PATCH', url: `/api/profesional/educacion/${FAKE_ID}` },
  { name: 'DELETE profesional/educacion/[id]', method: 'DELETE', url: `/api/profesional/educacion/${FAKE_ID}` },
  { name: 'GET profesional/educacion', method: 'GET', url: '/api/profesional/educacion' },
  { name: 'POST profesional/educacion', method: 'POST', url: '/api/profesional/educacion' },
  { name: 'GET profesional/google-calendar/callback', method: 'GET', url: '/api/profesional/google-calendar/callback' },
  { name: 'GET profesional/google-calendar/connect', method: 'GET', url: '/api/profesional/google-calendar/connect' },
  { name: 'POST profesional/google-calendar/disconnect', method: 'POST', url: '/api/profesional/google-calendar/disconnect' },
  { name: 'POST profesional/google-calendar/sync', method: 'POST', url: '/api/profesional/google-calendar/sync' },
  { name: 'GET profesional/onboarding', method: 'GET', url: '/api/profesional/onboarding' },
  { name: 'PATCH profesional/onboarding', method: 'PATCH', url: '/api/profesional/onboarding' },
];

test.describe('group-5: protected API without auth', () => {
  for (const row of protectedRows) {
    test(`${row.name} rejects unauthenticated request`, async ({ request }) => {
      const res = await request.fetch(row.url, {
        method: row.method,
        maxRedirects: 0,
        data: row.method === 'GET' ? undefined : {},
        failOnStatusCode: false,
      });
      expectDenied(res);
    });
  }
});

test.describe('group-5: public availability API', () => {
  test('GET profesional/[id]/disponibilidad/mes responds without server error', async ({ request }) => {
    const res = await request.get(`/api/profesional/${FAKE_ID}/disponibilidad/mes?month=2026-12`);
    expect(res.status()).toBeLessThan(500);
  });

  test('GET profesional/[id]/disponibilidad responds without server error', async ({ request }) => {
    const res = await request.get(`/api/profesional/${FAKE_ID}/disponibilidad?fecha=2026-12-10`);
    expect(res.status()).toBeLessThan(500);
  });
});

test.describe('group-5: authenticated professional (optional)', () => {
  const email = process.env.E2E_PRO_EMAIL;
  const password = process.env.E2E_PRO_PASSWORD;
  test.skip(!email || !password, 'E2E_PRO_EMAIL / E2E_PRO_PASSWORD not set');

  test('GET profesional/onboarding returns data after login', async ({ page }) => {
    await page.goto('/profesional/login');
    await page.getByLabel(/email|correo/i).fill(email!);
    await page.getByLabel(/contraseña|password/i).fill(password!);
    await page.getByRole('button', { name: /ingresar|iniciar|entrar|login/i }).click();
    await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 15000 });
    const res = await page.request.get('/api/profesional/onboarding');
    expect(res.status()).toBe(200);
  });
});
