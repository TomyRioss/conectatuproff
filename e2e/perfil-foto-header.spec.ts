/**
 * E2E — Foto de perfil en el header del dashboard: sin avatar propio y con foto de Google,
 * la foto se pide por el proxy /api/avatar y nunca directo a lh3.googleusercontent.com.
 *
 * Requiere E2E_PRO_EMAIL / E2E_PRO_PASSWORD (cuenta profesional); si faltan se saltea.
 *
 * La DB es solo lectura: las requests no-GET a /api/** (salvo /api/auth/**) se abortan.
 * Los datos llegan por SSR, así que se reemplazan avatarUrl/userImage en el payload del documento.
 */
import { test, expect, type Page } from '@playwright/test';

const EMAIL = process.env.E2E_PRO_EMAIL;
const PASSWORD = process.env.E2E_PRO_PASSWORD;

const GOOGLE_PHOTO = 'https://lh3.googleusercontent.com/a/e2e-foto-header=s96-c';
const PROXY_SRC = `/api/avatar?key=${encodeURIComponent(GOOGLE_PHOTO)}`;
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

async function blockWrites(page: Page) {
  await page.route('**/api/**', (route) => {
    const req = route.request();
    const { pathname } = new URL(req.url());
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method()) || pathname.startsWith('/api/auth/')) {
      return route.continue();
    }
    return route.abort();
  });
}

async function login(page: Page) {
  await page.goto('/profesional/login');
  await page.getByPlaceholder('tu@email.com').fill(EMAIL!);
  await page.getByPlaceholder('Mínimo 8 caracteres').fill(PASSWORD!);
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 30_000 });
}

/** Reemplaza una prop del payload RSC embebido en el HTML (JSON escapado dentro de un string JS). */
function replaceProp(html: string, prop: string, value: string | null) {
  const pattern = new RegExp(String.raw`(\\"${prop}\\":)(?:null|\\"(?:(?!\\")[\s\S])*\\")`, 'g');
  expect(html.match(pattern), `"${prop}" no está en el payload SSR`).not.toBeNull();
  const literal = value === null ? 'null' : `\\"${value}\\"`;
  return html.replace(pattern, (_match, key: string) => key + literal);
}

// El documento reescrito con route.fulfill no tiene IP de origen: Chrome lo trata como público y
// bloquea el WebSocket HMR del dev server local, así que la página nunca hidrata.
test.use({ launchOptions: { args: ['--disable-features=LocalNetworkAccessChecks'] } });

test.describe('Foto de perfil en el header', () => {
  test.skip(!EMAIL || !PASSWORD, 'Faltan E2E_PRO_EMAIL / E2E_PRO_PASSWORD');

  test('la foto de Google se muestra a través de /api/avatar', async ({ page }) => {
    await blockWrites(page);
    await login(page);
    await page.goto('/profesional/perfil');
    await page.waitForURL(/\/profesional\/dashboard\/perfil\/[^/]+$/);
    const profilePath = new URL(page.url()).pathname;

    await page.route(
      (url) => url.pathname === '/api/avatar',
      (route) => route.fulfill({ contentType: 'image/png', body: PNG }),
    );
    // Si el código pide la foto directo a Google, se registra y se responde sin salir a la red.
    const direct: string[] = [];
    await page.route(
      (url) => url.hostname === 'lh3.googleusercontent.com',
      (route) => {
        direct.push(route.request().url());
        return route.fulfill({ contentType: 'image/png', body: PNG });
      },
    );
    await page.route(
      (url) => url.pathname === profilePath,
      async (route) => {
        if (route.request().resourceType() !== 'document') return route.fallback();
        const response = await route.fetch();
        let body = await response.text();
        body = replaceProp(body, 'avatarUrl', null);
        body = replaceProp(body, 'userImage', GOOGLE_PHOTO);
        await route.fulfill({ response, body });
      },
    );

    await page.goto(profilePath);

    // Contenedor del avatar del header: el Avatar y su botón "Cambiar foto".
    const avatar = page.getByRole('button', { name: 'Cambiar foto', exact: true }).locator('..');
    await expect(avatar.locator('img')).toHaveAttribute('src', PROXY_SRC);
    // Sin texto: el fallback de iniciales desapareció.
    await expect(avatar).toHaveText('');
    await expect
      .poll(() => avatar.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    expect(direct).toEqual([]);
  });
});
