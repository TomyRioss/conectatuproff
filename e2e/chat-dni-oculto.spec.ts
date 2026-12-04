/**
 * E2E — Chat: el mensaje interno "El cliente compartió el frente de su DNI"
 * NO debe verse del lado del cliente (widget del perfil ni conversación completa).
 * El profesional sí lo ve, con "Ver foto" como link clickeable.
 *
 * Variables de entorno (si faltan, el bloque se saltea):
 *   E2E_CLIENT_EMAIL / E2E_CLIENT_PASSWORD -> cuenta CLIENTE
 *   E2E_PRO_EMAIL / E2E_PRO_PASSWORD       -> cuenta PROFESIONAL
 *
 * Regla: DB solo lectura. Solo se hacen GET.
 */
import { test, expect, type Page } from '@playwright/test';

const INTERNAL_TEXT = /compartió el frente de su DNI/i;

type Msg = { id: string; senderRole: string; body: string };

async function login(page: Page, path: string, email: string, password: string) {
  await page.goto(path);
  await page.getByPlaceholder('tu@email.com').fill(email);
  await page.getByPlaceholder('Mínimo 8 caracteres').fill(password);
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 30_000 });
}

async function getJson<T>(page: Page, url: string): Promise<T> {
  const res = await page.request.get(url);
  expect(res.ok(), `GET ${url} -> ${res.status()}`).toBeTruthy();
  return (await res.json()) as T;
}

test.describe('Chat: mensaje interno de DNI', () => {
  // El dev server compila rutas on-demand y la DB es remota.
  test.setTimeout(120_000);

  test.describe('cliente', () => {
    const EMAIL = process.env.E2E_CLIENT_EMAIL;
    const PASSWORD = process.env.E2E_CLIENT_PASSWORD;
    test.skip(!EMAIL || !PASSWORD, 'Faltan E2E_CLIENT_EMAIL / E2E_CLIENT_PASSWORD');

    test('la API no devuelve el mensaje de DNI al cliente', async ({ page }) => {
      await login(page, '/login', EMAIL!, PASSWORD!);
      const { conversations } = await getJson<{ conversations: { id: string; lastMessage: string | null }[] }>(
        page,
        '/api/mensajes',
      );
      test.skip(conversations.length === 0, 'La cuenta cliente no tiene conversaciones');

      for (const c of conversations) {
        expect(c.lastMessage ?? '').not.toMatch(INTERNAL_TEXT);
        const { messages } = await getJson<{ messages: Msg[] }>(page, `/api/mensajes/${c.id}`);
        for (const m of messages) {
          expect(m.body).not.toMatch(INTERNAL_TEXT);
          expect(m.body).not.toContain('/dni-frente');
        }
      }
    });

    test('la conversación completa no muestra el mensaje de DNI', async ({ page }) => {
      await login(page, '/login', EMAIL!, PASSWORD!);
      await page.goto('/cliente/mensajes');
      const links = page.locator('a[href^="/cliente/mensajes/"]');
      test.skip((await links.count()) === 0, 'La cuenta cliente no tiene conversaciones');
      await links.first().click();
      await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
      await expect(page.getByText(INTERNAL_TEXT)).toHaveCount(0);
      await expect(page.locator('a[href$="/dni-frente"]')).toHaveCount(0);
    });
  });

  test.describe('profesional', () => {
    const EMAIL = process.env.E2E_PRO_EMAIL;
    const PASSWORD = process.env.E2E_PRO_PASSWORD;
    test.skip(!EMAIL || !PASSWORD, 'Faltan E2E_PRO_EMAIL / E2E_PRO_PASSWORD');

    test('el profesional ve "Ver foto" como link clickeable', async ({ page }) => {
      await login(page, '/profesional/login', EMAIL!, PASSWORD!);
      const { conversations } = await getJson<{ conversations: { id: string }[] }>(page, '/api/mensajes');
      let target: string | null = null;
      for (const c of conversations) {
        const { messages } = await getJson<{ messages: Msg[] }>(page, `/api/mensajes/${c.id}`);
        if (messages.some((m) => INTERNAL_TEXT.test(m.body))) {
          target = c.id;
          break;
        }
      }
      test.skip(!target, 'Ninguna conversación del profesional tiene mensaje de DNI');

      await page.goto(`/profesional/mensajes/${target}`);
      const link = page.locator('a[href$="/dni-frente"]', { hasText: 'Ver foto' }).first();
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', /\/api\/citas\/[^/]+\/dni-frente$/);
      await expect(page.getByText('[Ver foto]')).toHaveCount(0); // sin markdown crudo (ni en la lista)
      await expect(page.getByText('](/api/citas')).toHaveCount(0);
    });
  });
});
