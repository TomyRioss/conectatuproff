/**
 * E2E — Administrar servicios: panel "Mis servicios" de /profesional/perfil y /profesional/servicios.
 *
 * Requiere E2E_PRO_EMAIL / E2E_PRO_PASSWORD (cuenta profesional); si faltan se saltea.
 *
 * La DB es solo lectura: toda request no-GET a /api/** (salvo /api/auth/**) se aborta,
 * y los PATCH/DELETE de servicios se responden en el navegador. En el panel, el GET de
 * servicios también se simula con estado en memoria. /profesional/servicios se renderiza
 * en el servidor, así que ese caso usa los datos reales (solo lectura).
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

type Failure = { status: number; error: string };

const base = { description: null, categoryId: null, imageUrl: null };

const ACTIVE: MockService = {
  ...base,
  id: 'e2e-activo',
  title: 'Masaje descontracturante',
  price: '15000',
  durationMin: 60,
  modality: 'IN_PERSON',
  status: 'ACTIVE',
};
const PAUSED: MockService = {
  ...base,
  id: 'e2e-pausado',
  title: 'Clase de yoga particular',
  price: '8500',
  durationMin: 45,
  modality: 'ONLINE',
  status: 'PAUSED',
};
const DRAFT: MockService = {
  ...base,
  id: 'e2e-borrador',
  title: 'Asesoría de nutrición',
  price: null,
  durationMin: 30,
  modality: null,
  status: 'DRAFT',
};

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
async function mockServices(
  page: Page,
  { seed = [ACTIVE, PAUSED, DRAFT], fail = {} }: { seed?: MockService[]; fail?: { PATCH?: Failure; DELETE?: Failure } } = {},
) {
  let services = seed.map((s) => ({ ...s }));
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

      const failure = fail[method];
      if (failure) return route.fulfill({ status: failure.status, json: { error: failure.error } });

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

function row(page: Page, title: string) {
  return page.getByTestId('manage-service').filter({ hasText: title });
}

function errorToast(page: Page, message: string) {
  return page.locator('[data-sonner-toast][data-type="error"]').filter({ hasText: message });
}

async function top(locator: Locator) {
  await expect(locator).toBeVisible();
  return (await locator.boundingBox())!.y;
}

test.describe('Administrar servicios', () => {
  test.skip(!EMAIL || !PASSWORD, 'Faltan E2E_PRO_EMAIL / E2E_PRO_PASSWORD');

  test.beforeEach(async ({ page }) => {
    await blockWrites(page);
    await login(page);
  });

  test('lista los servicios con estado, precio y duración, antes del resto del perfil', async ({ page }) => {
    await mockServices(page);
    const panel = await gotoPanel(page);
    await expect(panel.getByTestId('manage-service')).toHaveCount(3);

    const expected = [
      { service: ACTIVE, status: 'Activo', price: '$15.000', duration: '1 hora' },
      { service: PAUSED, status: 'Pausado', price: '$8.500', duration: '45 min' },
      { service: DRAFT, status: 'Borrador', price: 'Sin precio', duration: '30 min' },
    ];
    for (const { service, status, price, duration } of expected) {
      const item = row(page, service.title);
      await expect(item.getByRole('heading', { name: service.title })).toBeVisible();
      await expect(item.getByText(status, { exact: true })).toBeVisible();
      await expect(item.getByText(price, { exact: true })).toBeVisible();
      await expect(item.getByText(duration, { exact: true })).toBeVisible();
    }

    const servicesTop = await top(page.getByRole('heading', { name: 'Mis servicios' }));
    expect(servicesTop).toBeLessThan(await top(page.getByRole('heading', { name: 'Acerca de' })));
    expect(servicesTop).toBeLessThan(await top(page.getByRole('heading', { name: 'Mis publicaciones' })));
  });

  test('pausar y volver a activar un servicio', async ({ page }) => {
    const { writes } = await mockServices(page);
    await gotoPanel(page);
    const item = row(page, ACTIVE.title);
    const pause = item.getByRole('button', { name: `Pausar ${ACTIVE.title}`, exact: true });
    const activate = item.getByRole('button', { name: `Activar ${ACTIVE.title}`, exact: true });

    await pause.click();
    await expect(activate).toBeVisible();
    await expect(item.getByText('Pausado', { exact: true })).toBeVisible();
    expect(writes).toEqual([{ method: 'PATCH', id: ACTIVE.id, body: { status: 'PAUSED' } }]);

    await activate.click();
    await expect(pause).toBeVisible();
    await expect(item.getByText('Activo', { exact: true })).toBeVisible();
    expect(writes).toHaveLength(2);
    expect(writes[1]).toEqual({ method: 'PATCH', id: ACTIVE.id, body: { status: 'ACTIVE' } });
  });

  test('un borrador sin precio pide completarlo y no se puede activar', async ({ page }) => {
    await mockServices(page);
    await gotoPanel(page);
    const item = row(page, DRAFT.title);

    await expect(item.getByRole('link', { name: `Editar ${DRAFT.title}`, exact: true })).toHaveText('Completar');
    await expect(item.getByRole('button', { name: /^Activar/ })).toHaveCount(0);
    await expect(item.getByRole('button', { name: `Eliminar ${DRAFT.title}`, exact: true })).toBeVisible();
  });

  test('eliminar: cancelar no envía nada y confirmar borra una sola vez', async ({ page }) => {
    const { writes } = await mockServices(page);
    const panel = await gotoPanel(page);
    const trigger = row(page, ACTIVE.title).getByRole('button', { name: `Eliminar ${ACTIVE.title}`, exact: true });
    const dialog = page.getByRole('dialog');

    await trigger.click();
    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialog).toBeHidden();
    await expect(panel.getByTestId('manage-service')).toHaveCount(3);
    expect(writes).toEqual([]);

    await trigger.click();
    await dialog.getByRole('button', { name: 'Eliminar servicio' }).click();
    await expect(row(page, ACTIVE.title)).toHaveCount(0);
    await expect(dialog).toBeHidden();
    await expect(panel.getByTestId('manage-service')).toHaveCount(2);
    expect(writes).toEqual([{ method: 'DELETE', id: ACTIVE.id, body: null }]);
  });

  test('eliminar con turnos activos muestra el mensaje del servidor y conserva el servicio', async ({ page }) => {
    const error = 'Tenés 2 turno(s) activo(s) con este servicio. Cancelalos o pausá el servicio.';
    const { writes } = await mockServices(page, { fail: { DELETE: { status: 409, error } } });
    const panel = await gotoPanel(page);
    const dialog = page.getByRole('dialog');

    await row(page, ACTIVE.title).getByRole('button', { name: `Eliminar ${ACTIVE.title}`, exact: true }).click();
    await dialog.getByRole('button', { name: 'Eliminar servicio' }).click();
    await expect(errorToast(page, error)).toBeVisible();

    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialog).toBeHidden();
    await expect(row(page, ACTIVE.title)).toBeVisible();
    await expect(panel.getByTestId('manage-service')).toHaveCount(3);
    expect(writes).toHaveLength(1);
  });

  test('si falla el cambio de estado, avisa y no cambia nada', async ({ page }) => {
    const error = 'Error al guardar';
    const { writes } = await mockServices(page, { fail: { PATCH: { status: 500, error } } });
    await gotoPanel(page);
    const item = row(page, ACTIVE.title);
    const pause = item.getByRole('button', { name: `Pausar ${ACTIVE.title}`, exact: true });

    await pause.click();
    await expect(errorToast(page, error)).toBeVisible();
    await expect(pause).toBeEnabled();
    await expect(item.getByText('Activo', { exact: true })).toBeVisible();
    await expect(item.getByRole('button', { name: /^Activar/ })).toHaveCount(0);
    expect(writes).toHaveLength(1);
  });

  test('los links de editar y de nuevo servicio apuntan a su ruta', async ({ page }) => {
    await mockServices(page);
    const panel = await gotoPanel(page);

    for (const { id, title } of [ACTIVE, PAUSED, DRAFT]) {
      await expect(panel.getByRole('link', { name: `Editar ${title}`, exact: true })).toHaveAttribute(
        'href',
        `/profesional/servicios/${id}/editar`,
      );
    }
    await expect(panel.getByRole('link', { name: 'Nuevo servicio' })).toHaveAttribute('href', '/profesional/servicios/nuevo');
  });

  test('un título de 80 caracteres no desborda y los botones miden 44px o más', async ({ page }) => {
    const title = 'Supercalifragilistico'.repeat(4).slice(0, 80);
    await mockServices(page, { seed: [{ ...ACTIVE, title }, PAUSED, DRAFT] });
    const panel = await gotoPanel(page);
    await expect(panel.getByTestId('manage-service')).toHaveCount(3);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    const controls = panel.locator('a, button');
    // "Nuevo servicio" + Editar y Eliminar en las tres filas + Pausar y Activar.
    await expect(controls).toHaveCount(9);
    const viewportWidth = page.viewportSize()!.width;
    for (const control of await controls.all()) {
      const box = (await control.boundingBox())!;
      const name = (await control.getAttribute('aria-label')) ?? (await control.innerText());
      expect(box.height, `alto de "${name}"`).toBeGreaterThanOrEqual(44);
      expect(box.x + box.width, `borde derecho de "${name}"`).toBeLessThanOrEqual(viewportWidth);
    }
  });

  test('/profesional/servicios muestra las pestañas y las acciones de cada servicio', async ({ page }) => {
    const res = await page.request.get('/api/profesional/servicios');
    expect(res.ok()).toBeTruthy();
    const services: { status: Status }[] = await res.json();
    test.skip(services.length === 0, 'La cuenta no tiene servicios cargados');

    await page.goto('/profesional/servicios');
    // Las pestañas son estado de cliente: esperar la hidratación antes de clickear.
    await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});

    const tabs: { status: Status; name: RegExp }[] = [
      { status: 'ACTIVE', name: /^ACTIVO/ },
      { status: 'DRAFT', name: /^BORRADOR/ },
      { status: 'PAUSED', name: /^PAUSADO/ },
    ];
    for (const { name } of tabs) await expect(page.getByRole('button', { name })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Nuevo servicio' })).toBeVisible();

    for (const { status, name } of tabs) {
      const count = services.filter((s) => s.status === status).length;
      await page.getByRole('button', { name }).click();
      const rows = page.getByTestId('manage-service');
      await expect(rows).toHaveCount(count);
      for (const item of await rows.all()) {
        await expect(item.getByRole('link', { name: /^Editar / })).toBeVisible();
        await expect(item.getByRole('button', { name: /^Eliminar / })).toBeVisible();
        if (status === 'ACTIVE') await expect(item.getByRole('button', { name: /^Pausar / })).toBeVisible();
      }
    }
  });
});
