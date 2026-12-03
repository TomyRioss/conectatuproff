/**
 * E2E — FEATURE-MAP sección 5 (Área cliente).
 *
 * Variables de entorno requeridas (si faltan, todos los tests se saltean):
 *   E2E_CLIENT_EMAIL     -> email de una cuenta CLIENTE activa (login en /login)
 *   E2E_CLIENT_PASSWORD  -> contraseña de esa cuenta
 *
 * Regla: la DB es solo lectura. Las filas (mutación) solo verifican que el
 * botón / diálogo / formulario se abre y renderiza. Nunca se hace click en
 * guardar / enviar / eliminar / subir. Además, como red de seguridad, toda
 * request no-GET a /api/** (excepto /api/auth/**, necesario para el login)
 * se aborta en el navegador antes de llegar al servidor.
 *
 * Tests dependientes de datos (turnos, conversaciones, favoritos) se saltean
 * con un motivo explícito cuando la cuenta no tiene esos datos.
 */
import { test, expect, type Page } from '@playwright/test';

const EMAIL = process.env.E2E_CLIENT_EMAIL;
const PASSWORD = process.env.E2E_CLIENT_PASSWORD;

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
  await page.goto('/login');
  await page.getByPlaceholder('tu@email.com').fill(EMAIL!);
  await page.getByPlaceholder('Mínimo 8 caracteres').fill(PASSWORD!);
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 30_000 });
}

async function settle(page: Page) {
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
}

test.describe('Área cliente', () => {
  test.skip(!EMAIL || !PASSWORD, 'Faltan E2E_CLIENT_EMAIL / E2E_CLIENT_PASSWORD');

  test.beforeEach(async ({ page }) => {
    await blockWrites(page);
    await login(page);
  });

  test('VER MIS TURNOS', async ({ page }) => {
    await page.goto('/cliente/turnos');
    await expect(page).toHaveURL(/\/cliente\/turnos/);
    await expect(page.getByRole('heading', { name: 'Mis turnos', level: 1 })).toBeVisible();
    await expect(page.getByText('Historial completo de tus reservas.')).toBeVisible();
  });

  test('CANCELAR TURNO', async ({ page }) => {
    // (mutación) — solo verifica el botón y el confirm nativo; el confirm se descarta.
    await page.goto('/cliente/turnos');
    await settle(page);
    const cancel = page.getByRole('button', { name: 'Cancelar turno' }).first();
    test.skip((await cancel.count()) === 0, 'La cuenta no tiene turnos cancelables (>24h de anticipación)');
    await expect(cancel).toBeVisible();
    let confirmMessage = '';
    page.once('dialog', async (dialog) => {
      confirmMessage = dialog.message();
      await dialog.dismiss(); // dismiss => confirm() devuelve false => no hay PATCH
    });
    await cancel.click();
    await expect.poll(() => confirmMessage).toBe('¿Cancelar este turno?');
  });

  test('DEJAR RESEÑA', async ({ page }) => {
    // (mutación) — solo abre el diálogo; no se publica.
    await page.goto('/cliente/turnos');
    await settle(page);
    const trigger = page.getByRole('button', { name: 'Dejar reseña' }).first();
    test.skip((await trigger.count()) === 0, 'La cuenta no tiene turnos COMPLETED sin reseña');
    await trigger.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Dejar reseña' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: '5 de 5 estrellas' })).toBeVisible();
    await expect(dialog.getByPlaceholder('Contanos tu experiencia (opcional)')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('VER MI PERFIL CLIENTE', async ({ page }) => {
    await page.goto('/cliente/perfil');
    await page.waitForURL(/\/perfil\/cliente\//);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Información personal')).toBeVisible();
    await expect(page.getByText('Historial de reseñas')).toBeVisible();
  });

  test('EDITAR PERFIL CLIENTE', async ({ page }) => {
    // (mutación) — solo abre el modal; no se guarda.
    await page.goto('/cliente/perfil');
    await page.waitForURL(/\/perfil\/cliente\//);
    await page.getByRole('button', { name: 'Editar perfil' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Editar perfil' })).toBeVisible();
    await expect(dialog.getByLabel('Nombre')).toBeVisible();
    await expect(dialog.getByLabel('Apellido')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('SUBIR AVATAR CLIENTE', async ({ page }) => {
    // (mutación) — solo verifica el control de avatar dentro del modal; no se sube archivo.
    await page.goto('/cliente/perfil');
    await page.waitForURL(/\/perfil\/cliente\//);
    await page.getByRole('button', { name: 'Editar perfil' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('button', { name: 'Cambiar foto' })).toBeVisible();
    await expect(dialog.locator('input[type="file"]')).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');
    await expect(dialog.getByText('JPG, PNG o WebP · máx 5 MB')).toBeVisible();
    await page.keyboard.press('Escape');
  });

  test('LISTA CONVERSACIONES CLIENTE', async ({ page }) => {
    await page.goto('/cliente/mensajes');
    await expect(page).toHaveURL(/\/cliente\/mensajes$/);
    await expect(page.getByRole('heading', { name: 'Mensajes', level: 1 })).toBeVisible();
    const items = page.locator('a[href^="/cliente/mensajes/"]');
    if ((await items.count()) === 0) {
      await expect(page.getByText('Todavía no tenés conversaciones')).toBeVisible();
    } else {
      await expect(items.first()).toBeVisible();
    }
  });

  test('CHAT CLIENTE', async ({ page }) => {
    // (mutación) — solo abre el hilo y verifica el input; no se envía nada.
    await page.goto('/cliente/mensajes');
    const first = page.locator('a[href^="/cliente/mensajes/"]').first();
    test.skip((await first.count()) === 0, 'La cuenta no tiene conversaciones');
    await first.click();
    await page.waitForURL(/\/cliente\/mensajes\/[^/]+$/);
    await expect(page.getByPlaceholder('Escribí un mensaje...')).toBeVisible();
    await expect(page.getByText('Cargando mensajes...')).toBeHidden({ timeout: 15_000 });
  });

  test('VER FAVORITOS', async ({ page }) => {
    await page.goto('/favoritos');
    await expect(page).toHaveURL(/\/favoritos/);
    await expect(page.getByRole('heading', { name: 'Mis favoritos', level: 1 })).toBeVisible();
    const empty = page.getByText('Todavía no agregaste favoritos.');
    const sections = page.getByRole('heading', { level: 2, name: /^(Profesionales|Servicios)$/ });
    await expect(empty.or(sections.first())).toBeVisible();
  });

  test('QUITAR DE FAVORITOS', async ({ page }) => {
    // (mutación) — solo abre el menú y verifica la opción; no se selecciona.
    await page.goto('/favoritos');
    await settle(page);
    const menu = page.getByRole('button', { name: 'Más opciones' }).first();
    test.skip((await menu.count()) === 0, 'La cuenta no tiene favoritos');
    await menu.click();
    await expect(page.getByRole('menuitem', { name: 'Quitar de favoritos' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menuitem', { name: 'Quitar de favoritos' })).toBeHidden();
  });
});
