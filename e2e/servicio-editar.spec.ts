/**
 * E2E — FEATURE-MAP sección 9: editar un servicio publicado y alta con autosave.
 *
 * Requiere E2E_PRO_EMAIL / E2E_PRO_PASSWORD (si faltan, se saltea).
 *
 * La DB es solo lectura: toda request no-GET a /api/** (excepto /api/auth/**,
 * usada por el login) se responde en el navegador y queda registrada en
 * `writes`. Nunca llega al servidor.
 */
import { test, expect, type Page } from '@playwright/test';

const EMAIL = process.env.E2E_PRO_EMAIL;
const PASSWORD = process.env.E2E_PRO_PASSWORD;

const SERVICES_API = '/api/profesional/servicios';

type Write = { method: string; path: string; body: Record<string, unknown> | null };
type Service = { id: string; title: string; status: string; price: unknown; durationMin: number | null };

async function mockWrites(page: Page) {
  const writes: Write[] = [];
  const patch = { status: 200, json: { id: 'srv-1' } as Record<string, unknown> };

  let postGate: Promise<void> = Promise.resolve();

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const { pathname } = new URL(req.url());
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method()) || pathname.startsWith('/api/auth/')) {
      return route.continue();
    }
    let body: Write['body'] = null;
    try {
      body = req.postDataJSON();
    } catch {
      // cuerpo no JSON (subidas): solo importa que quede registrado
    }
    writes.push({ method: req.method(), path: pathname, body });
    if (req.method() === 'POST') {
      await postGate;
      return route.fulfill({ status: 201, json: { id: 'srv-1' } });
    }
    return route.fulfill(patch);
  });

  return {
    /** Solo las escrituras de servicios (ignora las del resto de la app). */
    services: () => writes.filter((w) => w.path.startsWith(SERVICES_API)),
    /** Retiene las respuestas a los POST hasta llamar a la función devuelta. */
    holdPosts() {
      let release = () => {};
      postGate = new Promise<void>((resolve) => (release = resolve));
      return release;
    },
    failPatch(status: number, json: Record<string, unknown>) {
      patch.status = status;
      patch.json = json;
    },
  };
}

/**
 * La señal de login es la respuesta del callback de credentials, que ya trae la
 * cookie de sesión. No se espera el router.push('/') posterior: en dev la home
 * puede tardar en renderizar más que el timeout del test.
 */
async function login(page: Page) {
  await page.goto('/profesional/login');
  await settle(page);
  await page.getByPlaceholder('tu@email.com').fill(EMAIL!);
  await page.getByPlaceholder('Mínimo 8 caracteres').fill(PASSWORD!);
  const callback = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/auth/callback/credentials');
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
  const { url } = (await (await callback).json()) as { url: string };
  expect(new URL(url).searchParams.get('error'), 'login rechazado').toBeNull();
}

/** Espera la hidratación: antes de eso los fill/click se pierden. */
async function settle(page: Page) {
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
}

/** Abre el editor de un servicio ACTIVE real; saltea el test si no hay uno utilizable. */
async function openActiveService(page: Page) {
  const res = await page.request.get(SERVICES_API);
  expect(res.ok(), `GET ${SERVICES_API} respondió ${res.status()}`).toBeTruthy();
  const services = (await res.json()) as Service[];
  // "Guardar" exige nombre, precio y duración: sin eso no llega a enviar.
  const service = services.find(
    (s) => s.status === 'ACTIVE' && s.title.trim() && Number(s.price) > 0 && Number(s.durationMin) > 0,
  );
  test.skip(!service, 'La cuenta no tiene un servicio ACTIVE con precio y duración');

  await page.goto(`/profesional/servicios/${service!.id}/editar`);
  await expect(page.getByLabel('Nombre del servicio')).toHaveValue(service!.title);
  await settle(page);
  return service!;
}

const nameInput = (page: Page) => page.getByLabel('Nombre del servicio');
const saveButton = (page: Page) => page.getByRole('button', { name: 'Guardar', exact: true });
const continueButton = (page: Page) => page.getByRole('button', { name: 'Continuar', exact: true });
const nameHeading = (page: Page) => page.getByRole('heading', { name: '¿Cómo se llama tu servicio?' });

test.describe('Servicios — editar y crear', () => {
  test.skip(!EMAIL || !PASSWORD, 'Faltan E2E_PRO_EMAIL / E2E_PRO_PASSWORD');

  let api: Awaited<ReturnType<typeof mockWrites>>;

  test.beforeEach(async ({ page }) => {
    api = await mockWrites(page);
    await login(page);
  });

  test('editar un servicio activo no hace autosave', async ({ page }) => {
    const service = await openActiveService(page);
    await nameInput(page).fill(`${service.title} e2e`);
    await expect(nameInput(page)).toHaveValue(`${service.title} e2e`);
    // El autosave del alta dispara a los 900 ms.
    await page.waitForTimeout(2_000);
    expect(api.services()).toEqual([]);
  });

  test('Guardar envía un solo PATCH sin status y vuelve al listado', async ({ page }) => {
    const service = await openActiveService(page);
    const title = `${service.title} e2e`;
    await nameInput(page).fill(title);
    await saveButton(page).click();

    await expect(page.getByText('Cambios guardados')).toBeVisible();
    await expect(page).toHaveURL(/\/profesional\/servicios$/);
    await page.waitForTimeout(1_500);

    const writes = api.services();
    expect(writes).toHaveLength(1);
    expect(writes[0]).toMatchObject({ method: 'PATCH', path: `${SERVICES_API}/${service.id}` });
    expect(writes[0].body).toMatchObject({ title });
    expect(writes[0].body).not.toHaveProperty('status');
    // Un [] borraría los packs guardados del servicio.
    expect(writes[0].body).not.toHaveProperty('sessionPackages');
  });

  test('vaciar la descripción desde el encabezado envía null', async ({ page }) => {
    await openActiveService(page);
    await page.getByRole('button', { name: 'Paso 4: Descripción' }).click();
    const description = page.getByLabel('Describí tu servicio');
    // Escribe primero para que el vaciado sea un cambio real aunque ya estuviera vacía.
    await description.fill('temporal');
    await description.fill('');
    await saveButton(page).click();

    await expect(page.getByText('Cambios guardados')).toBeVisible();
    const writes = api.services();
    expect(writes).toHaveLength(1);
    expect(writes[0].method).toBe('PATCH');
    expect(writes[0].body?.description).toBeNull();
  });

  test('sin nombre, Guardar vuelve al paso 1 y no envía nada', async ({ page }) => {
    await openActiveService(page);
    await nameInput(page).fill('');
    await page.getByRole('button', { name: 'Paso 4: Descripción' }).click();
    await expect(nameHeading(page)).toBeHidden();
    await saveButton(page).click();

    await expect(nameHeading(page)).toBeVisible();
    await expect(page.getByText('Ponele un nombre al servicio')).toBeVisible();
    await expect(page).toHaveURL(/\/editar$/);
    expect(api.services()).toEqual([]);
  });

  test('PATCH 500 muestra el error y no sale de la página', async ({ page }) => {
    await openActiveService(page);

    api.failPatch(500, {});
    await saveButton(page).click();
    await expect(page.getByText('No se pudieron guardar los cambios')).toBeVisible();
    await expect(page).toHaveURL(/\/editar$/);

    api.failPatch(500, { error: 'Error simulado del servidor' });
    await saveButton(page).click();
    await expect(page.getByText('Error simulado del servidor')).toBeVisible();
    await expect(page).toHaveURL(/\/editar$/);
    await expect(saveButton(page)).toBeEnabled();
  });

  test('alta nueva: autosave DRAFT y publicar envía ACTIVE', async ({ page }) => {
    await page.goto('/profesional/servicios/nuevo');
    await expect(nameHeading(page)).toBeVisible();
    await settle(page);

    const created = page.waitForResponse(
      (r) => r.request().method() === 'POST' && new URL(r.url()).pathname === SERVICES_API,
    );
    await nameInput(page).fill('Servicio e2e');
    await created;
    expect(api.services()[0].body).toMatchObject({ title: 'Servicio e2e', status: 'DRAFT' });

    await continueButton(page).click();
    await page.getByLabel('Precio (ARS)').fill('50000');
    await page.getByLabel(/^Duración \(horas\)/).selectOption('60');
    for (const step of ['Paso 3: Horarios', 'Paso 4: Descripción', 'Paso 5: Mostrá tu trabajo!', 'Paso 6: Revisar']) {
      await continueButton(page).click();
      // En el alta los pasos del encabezado están deshabilitados: solo marcan dónde estás.
      await expect(page.getByRole('button', { name: step })).toHaveAttribute('aria-current', 'step');
    }
    await page.getByRole('button', { name: 'Publicar servicio' }).click();

    await expect(page.getByText('Servicio publicado')).toBeVisible();
    await expect(page).toHaveURL(/\/profesional\/servicios$/);
    // Un autosave rezagado llegaría dentro de los 900 ms.
    await page.waitForTimeout(2_000);

    const [first, ...rest] = api.services();
    expect(first.method).toBe('POST');
    expect(rest.every((w) => w.method === 'PATCH' && w.path === `${SERVICES_API}/srv-1`)).toBeTruthy();
    const statuses = api.services().map((w) => w.body?.status);
    expect(statuses.at(-1)).toBe('ACTIVE');
    expect(statuses.slice(0, -1).every((s) => s === 'DRAFT')).toBeTruthy();
  });

  test('publicar con el autosave en vuelo no duplica el borrador', async ({ page }) => {
    const releasePosts = api.holdPosts();
    await page.goto('/profesional/servicios/nuevo');
    await expect(nameHeading(page)).toBeVisible();
    await settle(page);

    await nameInput(page).fill('Servicio e2e');
    await expect.poll(() => api.services().length).toBe(1);

    await continueButton(page).click();
    await page.getByLabel('Precio (ARS)').fill('50000');
    await page.getByLabel(/^Duración \(horas\)/).selectOption('60');
    for (const step of ['Paso 3: Horarios', 'Paso 4: Descripción', 'Paso 5: Mostrá tu trabajo!', 'Paso 6: Revisar']) {
      await continueButton(page).click();
      await expect(page.getByRole('button', { name: step })).toHaveAttribute('aria-current', 'step');
    }
    await page.getByRole('button', { name: 'Publicar servicio' }).click();
    await expect(page.getByRole('button', { name: 'Publicando...' })).toBeDisabled();

    // El POST del borrador sigue sin respuesta 3 s después de publicar: no se envía nada más.
    await page.waitForTimeout(3_000);
    expect(api.services()).toHaveLength(1);
    releasePosts();

    await expect(page.getByText('Servicio publicado')).toBeVisible();
    await expect(page).toHaveURL(/\/profesional\/servicios$/);
    await page.waitForTimeout(2_000);

    expect(api.services().map((w) => [w.method, w.path, w.body?.status])).toEqual([
      ['POST', SERVICES_API, 'DRAFT'],
      ['PATCH', `${SERVICES_API}/srv-1`, 'ACTIVE'],
    ]);
  });

  test('"Ayuda" no aparece en el wizard (editar y nuevo)', async ({ page }) => {
    const assistant = page.getByRole('button', { name: /Abrir asistente|Mostrar asistente/ });

    await openActiveService(page);
    await expect(assistant).toHaveCount(0);

    await page.goto('/profesional/servicios/nuevo');
    await expect(nameHeading(page)).toBeVisible();
    await settle(page);
    await expect(assistant).toHaveCount(0);

    // Control: en el listado sí está, así el selector no pasa en vacío.
    await page.goto('/profesional/servicios');
    await expect(assistant).toBeVisible();
  });

  test('el pie del paso 2 de edición no desborda en horizontal', async ({ page }) => {
    await openActiveService(page);
    await page.getByRole('button', { name: 'Paso 2: Precio y duración' }).click();
    await expect(page.getByRole('heading', { name: 'Precio y duración' })).toBeVisible();

    const footer = saveButton(page).locator('xpath=../..');
    expect(await footer.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);

    const width = page.viewportSize()!.width;
    for (const button of await footer.getByRole('button').all()) {
      const box = (await button.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
});
