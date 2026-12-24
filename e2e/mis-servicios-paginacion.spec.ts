/**
 * E2E — Paginación de "Mis servicios" en /profesional/perfil (máximo 5 por página).
 *
 * Requiere E2E_PRO_EMAIL / E2E_PRO_PASSWORD (cuenta profesional); si faltan se saltea.
 *
 * La DB es solo lectura: toda request no-GET a /api/** (salvo /api/auth/**) se aborta,
 * y el GET/PATCH/DELETE de servicios se responde en el navegador con estado en memoria.
 */
import { test, expect, type Locator, type Page } from '@playwright/test';

const EMAIL = process.env.E2E_PRO_EMAIL;
const PASSWORD = process.env.E2E_PRO_PASSWORD;

type Status = 'ACTIVE' | 'DRAFT' | 'PAUSED';

type MockService = {
  id: string;
  title: string;
  description: string | null;
  price: string | null;
  durationMin: number | null;
  modality: 'ONLINE' | 'IN_PERSON' | 'HYBRID' | null;
  categoryId: string | null;
  imageUrl: string | null;
  status: Status;
};

type Write = { method: string; id: string; body: unknown };

const title = (n: number) => `Servicio ${String(n).padStart(2, '0')}`;

/** Títulos consecutivos, de `from` a `to` inclusive. */
const titles = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => title(from + i));

function makeServices(count: number): MockService[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `e2e-servicio-${i + 1}`,
    title: title(i + 1),
    description: null,
    price: '15000',
    durationMin: 60,
    modality: 'IN_PERSON',
    categoryId: null,
    imageUrl: null,
    status: 'ACTIVE',
  }));
}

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

/** API de servicios simulada con estado. Se registra después de blockWrites, así que tiene prioridad. */
async function mockServices(page: Page, count: number) {
  let services = makeServices(count);
  const writes: Write[] = [];

  await page.route(
    (url) => url.pathname === '/api/profesional/servicios' || url.pathname.startsWith('/api/profesional/servicios/'),
    async (route) => {
      const req = route.request();
      const method = req.method();
      const { pathname } = new URL(req.url());

      if (pathname === '/api/profesional/servicios') {
        return method === 'GET' ? route.fulfill({ json: services }) : route.fallback();
      }

      const id = pathname.split('/').pop()!;
      if (method !== 'PATCH' && method !== 'DELETE') return route.fallback();

      const body: { status?: Status } | null = method === 'PATCH' ? req.postDataJSON() : null;
      writes.push({ method, id, body });

      if (method === 'DELETE') {
        services = services.filter((s) => s.id !== id);
        return route.fulfill({ json: { ok: true } });
      }
      services = services.map((s) => (s.id === id ? { ...s, ...body } : s));
      return route.fulfill({ json: services.find((s) => s.id === id) ?? {} });
    },
  );

  return { writes };
}

async function gotoPanel(page: Page) {
  await page.goto('/profesional/perfil');
  await page.waitForURL(/\/profesional\/dashboard\/perfil\/[^/]+$/);
  const panel = page.getByRole('region', { name: 'Mis servicios' });
  await expect(panel).toBeVisible();
  return panel;
}

function pager(panel: Locator) {
  const nav = panel.getByRole('navigation', { name: 'Paginación' });
  return {
    nav,
    prev: nav.getByRole('button', { name: 'Página anterior', exact: true }),
    next: nav.getByRole('button', { name: 'Página siguiente', exact: true }),
    number: (n: number) => nav.getByRole('button', { name: `Página ${n}`, exact: true }),
  };
}

/** Comprueba las filas visibles (en orden), la página activa y los extremos deshabilitados. */
async function expectPage(panel: Locator, current: number, total: number, visible: string[]) {
  const { prev, next, number } = pager(panel);
  await expect(panel.getByTestId('manage-service').getByRole('heading')).toHaveText(visible);

  for (let n = 1; n <= total; n++) {
    if (n === current) await expect(number(n)).toHaveAttribute('aria-current', 'page');
    else await expect(number(n)).not.toHaveAttribute('aria-current', 'page');
  }
  await expect(number(total + 1)).toHaveCount(0);

  if (current === 1) await expect(prev).toBeDisabled();
  else await expect(prev).toBeEnabled();
  if (current === total) await expect(next).toBeDisabled();
  else await expect(next).toBeEnabled();
}

test.describe('Paginación de Mis servicios', () => {
  test.skip(!EMAIL || !PASSWORD, 'Faltan E2E_PRO_EMAIL / E2E_PRO_PASSWORD');

  test.beforeEach(async ({ page }) => {
    await blockWrites(page);
    await login(page);
  });

  test('12 servicios se reparten en páginas de 5, 5 y 2', async ({ page }) => {
    await mockServices(page, 12);
    const panel = await gotoPanel(page);
    const { prev, next, number } = pager(panel);

    await expectPage(panel, 1, 3, titles(1, 5));
    await next.click();
    await expectPage(panel, 2, 3, titles(6, 10));
    await next.click();
    await expectPage(panel, 3, 3, titles(11, 12));
    await prev.click();
    await expectPage(panel, 2, 3, titles(6, 10));
    await number(1).click();
    await expectPage(panel, 1, 3, titles(1, 5));
    await number(3).click();
    await expectPage(panel, 3, 3, titles(11, 12));
  });

  test('con 5 servicios no hay controles de paginación', async ({ page }) => {
    await mockServices(page, 5);
    const panel = await gotoPanel(page);

    await expect(panel.getByTestId('manage-service')).toHaveCount(5);
    await expect(pager(panel).nav).toHaveCount(0);
    await expect(panel.getByRole('button', { name: /^Página / })).toHaveCount(0);
  });

  test('eliminar el único servicio de la página 2 vuelve a la página 1', async ({ page }) => {
    const { writes } = await mockServices(page, 6);
    const panel = await gotoPanel(page);
    const dialog = page.getByRole('dialog');

    await pager(panel).number(2).click();
    await expectPage(panel, 2, 2, titles(6, 6));

    await panel.getByRole('button', { name: `Eliminar ${title(6)}`, exact: true }).click();
    await dialog.getByRole('button', { name: 'Eliminar servicio' }).click();
    await expect(dialog).toBeHidden();

    await expect(panel.getByTestId('manage-service').getByRole('heading')).toHaveText(titles(1, 5));
    await expect(pager(panel).nav).toHaveCount(0);
    expect(writes).toEqual([{ method: 'DELETE', id: 'e2e-servicio-6', body: null }]);
  });

  test('pausar y activar en la página 2 mantiene la página', async ({ page }) => {
    const { writes } = await mockServices(page, 12);
    const panel = await gotoPanel(page);
    await pager(panel).number(2).click();

    const item = panel.getByTestId('manage-service').filter({ hasText: title(7) });
    const pause = item.getByRole('button', { name: `Pausar ${title(7)}`, exact: true });
    const activate = item.getByRole('button', { name: `Activar ${title(7)}`, exact: true });

    await pause.click();
    await expect(activate).toBeEnabled();
    await expect(item.getByText('Pausado', { exact: true })).toBeVisible();
    await expectPage(panel, 2, 3, titles(6, 10));

    await activate.click();
    await expect(pause).toBeEnabled();
    await expect(item.getByText('Activo', { exact: true })).toBeVisible();
    await expectPage(panel, 2, 3, titles(6, 10));

    expect(writes).toEqual([
      { method: 'PATCH', id: 'e2e-servicio-7', body: { status: 'PAUSED' } },
      { method: 'PATCH', id: 'e2e-servicio-7', body: { status: 'ACTIVE' } },
    ]);
  });

  test('a 375px la paginación no produce desborde horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 846 });
    // 30 servicios = 6 páginas, para exigir el ancho de los controles.
    await mockServices(page, 30);
    const panel = await gotoPanel(page);
    const { nav, next } = pager(panel);
    await expect(nav).toBeVisible();

    for (let current = 1; current <= 6; current++) {
      await expect(panel.getByTestId('manage-service').getByRole('heading')).toHaveText(
        titles((current - 1) * 5 + 1, current * 5),
      );

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `desborde en página ${current}`).toBeLessThanOrEqual(0);

      for (const control of await nav.getByRole('button').all()) {
        const box = (await control.boundingBox())!;
        expect(box.x, `borde izquierdo en página ${current}`).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, `borde derecho en página ${current}`).toBeLessThanOrEqual(375);
      }

      if (current < 6) await next.click();
    }
  });
});
