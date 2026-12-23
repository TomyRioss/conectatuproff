/**
 * E2E — Alta del primer servicio: popup que se abre al terminar el registro profesional.
 *
 * Variables de entorno requeridas (si faltan, todos los tests se saltean):
 *   E2E_PRO_EMAIL / E2E_PRO_PASSWORD -> cuenta PROFESIONAL verificada
 *
 * Regla: la DB es solo lectura. Toda request no-GET a /api/** (excepto /api/auth/**)
 * se simula o se aborta. /api/categorias y /api/profesional/servicios son siempre
 * simulados, así el resultado no depende de los servicios reales de la cuenta.
 *
 * Registro completo: se simulan el alta (/api/register/profesional) y el callback de
 * credentials de NextAuth. signIn({ redirect: false }) solo lee `url` de esa respuesta
 * y no recibe cookie nueva, por lo que la sesión real sigue siendo la de prueba.
 */
import { test, expect, type Page } from '@playwright/test';

const EMAIL = process.env.E2E_PRO_EMAIL;
const PASSWORD = process.env.E2E_PRO_PASSWORD;

const CATEGORY = { id: 'cat-e2e', name: 'Categoría E2E', slug: 'categoria-e2e', subcategories: [] };
const WELCOME_TITLE = /creá tu primer servicio/;
const SERVICE_TITLE = 'Clase de pilates E2E';

type Service = {
  id: string;
  title: string;
  description: null;
  price: number;
  durationMin: number;
  modality: null;
  categoryId: string;
  imageUrl: null;
  status: 'ACTIVE';
};

function service(title: string, price = 15000, durationMin = 60): Service {
  return {
    id: 'srv-e2e',
    title,
    description: null,
    price,
    durationMin,
    modality: null,
    categoryId: CATEGORY.id,
    imageUrl: null,
    status: 'ACTIVE',
  };
}

function json(body: unknown, status = 200) {
  return { status, contentType: 'application/json', body: JSON.stringify(body) };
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

/** Simula categorías y servicios con estado. `state` se puede mutar desde el test. */
async function mockServices(page: Page, initial: Service[] = []) {
  const state = {
    services: [...initial],
    failGet: false,
    failPost: false,
    posts: [] as Record<string, unknown>[],
  };
  await page.route('**/api/categorias', (route) => route.fulfill(json([CATEGORY])));
  await page.route('**/api/profesional/servicios', (route) => {
    const req = route.request();
    if (req.method() === 'GET') {
      return route.fulfill(state.failGet ? json({ error: 'mock' }, 500) : json(state.services));
    }
    if (req.method() !== 'POST') return route.abort();
    const body = req.postDataJSON() as Record<string, unknown>;
    state.posts.push(body);
    if (state.failPost) return route.fulfill(json({ error: 'Error al crear servicio' }, 500));
    const created = service(String(body.title), Number(body.price), Number(body.durationMin));
    state.services.push(created);
    return route.fulfill(json(created, 201));
  });
  return state;
}

const section = (page: Page) => page.locator('#mis-servicios');
const welcomeDialog = (page: Page) => page.getByRole('dialog', { name: WELCOME_TITLE });
const emptyCta = (page: Page) => section(page).getByRole('button', { name: 'Crear mi primer servicio' });

async function openWelcome(page: Page) {
  await page.goto('/profesional/perfil?bienvenida=1');
  await page.waitForURL(/\/profesional\/dashboard\/perfil\/[^/?]+\?bienvenida=1$/);
  const dialog = welcomeDialog(page);
  await expect(dialog).toBeVisible();
  return dialog;
}

async function fillService(page: Page) {
  const dialog = welcomeDialog(page);
  // Las categorías llegan después de abrir: esperar la opción antes de elegirla.
  await expect(dialog.getByLabel('Categoría').locator(`option[value="${CATEGORY.id}"]`)).toBeAttached();
  await dialog.getByLabel('Nombre del servicio').fill(SERVICE_TITLE);
  await dialog.getByLabel('Categoría').selectOption(CATEGORY.id);
  await dialog.getByLabel('Precio (ARS)').fill('15000');
  await dialog.getByLabel('Duración').selectOption('60');
}

test.describe('Primer servicio', () => {
  test.skip(!EMAIL || !PASSWORD, 'Faltan E2E_PRO_EMAIL / E2E_PRO_PASSWORD');

  test.beforeEach(async ({ page }) => {
    // El dev server compila rutas on-demand y cada test incluye login.
    test.setTimeout(90_000);
    await blockWrites(page);
    await login(page);
  });

  test('registro completo termina en el dashboard con el popup abierto', async ({ page }) => {
    await mockServices(page);
    const registerCalls: string[] = [];
    const signInCalls: string[] = [];

    await page.route('**/api/register/check-username**', (route) => route.fulfill(json({ available: true })));
    await page.route('**/api/subcategorias', (route) => route.fulfill(json([{ name: 'Pilates' }])));
    await page.route('**/api/register/profesional', (route) => {
      registerCalls.push(route.request().method());
      return route.fulfill(json({ ok: true }));
    });
    await page.route('**/api/auth/callback/credentials**', (route) => {
      signInCalls.push(route.request().method());
      return route.fulfill(json({ url: new URL('/profesional/register', route.request().url()).href }));
    });
    await page.route('https://apis.datos.gob.ar/georef/api/provincias**', (route) =>
      route.fulfill(json({ provincias: [{ id: '02', nombre: 'Ciudad Autónoma de Buenos Aires' }] }))
    );
    await page.route('https://apis.datos.gob.ar/georef/api/municipios**', (route) =>
      route.fulfill(json({ municipios: [{ id: '02001', nombre: 'Palermo' }] }))
    );

    await page.goto('/profesional/register');
    await page.getByLabel('Nombre', { exact: true }).fill('Ana');
    await page.getByLabel('Apellido').fill('Lopez');
    await page.getByLabel('Nombre de usuario').fill('ana_lopez_e2e');
    await page.getByLabel('Email').fill('ana-e2e@example.com');
    await page.getByPlaceholder('Mínimo 8 caracteres').fill('password123');
    await page.getByPlaceholder('Repetí tu contraseña').fill('password123');
    await page.getByLabel('Profesión').fill('Pilates');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByText('Paso 2 de 2')).toBeVisible();

    await page.getByLabel('Teléfono').fill('+54 11 1234-5678');
    // Los <label> de provincia y municipio no están asociados a su <select>.
    await page.locator('form select').nth(0).selectOption('02');
    await page.locator('form select').nth(1).selectOption('Palermo');
    await page.getByRole('button', { name: 'Crear cuenta profesional' }).click();

    await page.waitForURL(/\/profesional\/dashboard\/perfil\/[^/?]+\?bienvenida=1$/, { timeout: 45_000 });
    await expect(welcomeDialog(page)).toBeVisible();
    expect(registerCalls).toEqual(['POST']);
    expect(signInCalls).toEqual(['POST']);
  });

  test('con la marca y sin servicios el popup abre (la redirección conserva la marca)', async ({ page }) => {
    await mockServices(page);
    await openWelcome(page);
  });

  test('con la marca y 1 servicio el popup no abre', async ({ page }) => {
    await mockServices(page, [service('Servicio existente')]);
    await page.goto('/profesional/perfil?bienvenida=1');
    await page.waitForURL(/\?bienvenida=1$/);
    await expect(section(page).getByRole('heading', { name: 'Servicio existente' })).toBeVisible();
    await expect(welcomeDialog(page)).toHaveCount(0);
  });

  test('sin la marca el popup no abre', async ({ page }) => {
    await mockServices(page);
    await page.goto('/profesional/perfil');
    await page.waitForURL(/\/profesional\/dashboard\/perfil\/[^/?]+$/);
    await expect(emptyCta(page)).toBeVisible();
    await expect(welcomeDialog(page)).toHaveCount(0);
  });

  test('enviar vacío muestra 4 errores, enfoca el nombre y no hace POST', async ({ page }) => {
    const state = await mockServices(page);
    const dialog = await openWelcome(page);
    await expect(dialog.getByLabel('Categoría').locator(`option[value="${CATEGORY.id}"]`)).toBeAttached();

    await dialog.getByRole('button', { name: 'Publicar servicio' }).click();

    await expect(dialog.getByRole('alert')).toHaveText([
      'Escribí el nombre del servicio.',
      'Elegí una categoría.',
      'Ingresá un precio mayor a $0.',
      'Elegí cuánto dura.',
    ]);
    await expect(dialog.getByLabel('Nombre del servicio')).toBeFocused();
    expect(state.posts).toHaveLength(0);
  });

  test('alta correcta: body del POST, estado de éxito y servicio en Mis servicios', async ({ page }) => {
    const state = await mockServices(page);
    await openWelcome(page);
    const username = new URL(page.url()).pathname.split('/').pop()!;
    await fillService(page);

    await welcomeDialog(page).getByRole('button', { name: 'Publicar servicio' }).click();

    const success = page.getByRole('dialog', { name: 'Tu servicio ya está publicado' });
    await expect(success).toBeVisible();
    expect(state.posts).toEqual([
      { title: SERVICE_TITLE, categoryId: CATEGORY.id, price: 15000, durationMin: 60 },
    ]);
    await expect(success.getByRole('link', { name: 'Agregar fotos y descripción' })).toHaveAttribute(
      'href',
      '/profesional/servicios/srv-e2e/editar'
    );
    await expect(success.getByRole('link', { name: 'Ver mi perfil público' })).toHaveAttribute(
      'href',
      `/perfil/profesional/${username}`
    );

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Tu servicio ya está publicado' })).toHaveCount(0);
    await expect(section(page).getByRole('heading', { name: SERVICE_TITLE })).toBeVisible();
  });

  test('POST 500 muestra toast y conserva los datos', async ({ page }) => {
    const state = await mockServices(page);
    state.failPost = true;
    const dialog = await openWelcome(page);
    await fillService(page);

    await dialog.getByRole('button', { name: 'Publicar servicio' }).click();

    await expect(page.getByText('Error al crear servicio')).toBeVisible();
    await expect(dialog.getByLabel('Nombre del servicio')).toHaveValue(SERVICE_TITLE);
    await expect(dialog.getByLabel('Categoría')).toHaveValue(CATEGORY.id);
    await expect(dialog.getByLabel('Precio (ARS)')).toHaveValue(/15\.000/);
    await expect(dialog.getByLabel('Duración')).toHaveValue('60');
    await expect(dialog.getByRole('button', { name: 'Publicar servicio' })).toBeEnabled();
    expect(state.posts).toHaveLength(1);
  });

  test('"Lo hago después" cierra, quita la marca y se puede reabrir', async ({ page }) => {
    await mockServices(page);
    const dialog = await openWelcome(page);

    await dialog.getByRole('button', { name: 'Lo hago después' }).click();
    await expect(welcomeDialog(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/profesional\/dashboard\/perfil\/[^/?]+$/);

    await page.reload();
    await expect(emptyCta(page)).toBeVisible();
    await expect(welcomeDialog(page)).toHaveCount(0);

    await emptyCta(page).click();
    await expect(welcomeDialog(page)).toBeVisible();
  });

  test('GET 500 muestra mensaje y "Reintentar" recupera la lista', async ({ page }) => {
    const state = await mockServices(page, [service('Servicio existente')]);
    state.failGet = true;
    await page.goto('/profesional/perfil');
    await expect(section(page).getByText('No pudimos cargar tus servicios.')).toBeVisible();

    state.failGet = false;
    await section(page).getByRole('button', { name: 'Reintentar' }).click();

    await expect(section(page).getByRole('heading', { name: 'Servicio existente' })).toBeVisible();
    await expect(section(page).getByText('No pudimos cargar tus servicios.')).toHaveCount(0);
  });
});
