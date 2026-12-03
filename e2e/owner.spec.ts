/**
 * FEATURE-MAP §12 — Panel owner (admin) UI.
 *
 * Variables de entorno requeridas (credenciales en CREDENTIALS.md, no hardcodear):
 *   E2E_OWNER_EMAIL     email de una cuenta con rol OWNER o SUPER_ADMIN
 *   E2E_OWNER_PASSWORD  contraseña de esa cuenta
 * Si faltan, los tests autenticados se saltean (test.skip).
 *
 * DB solo lectura: los controles de mutación solo se abren / se verifica que
 * rendericen. Nunca se confirma una acción (Guardar, Eliminar, Aprobar, etc.).
 */
import { test, expect, type Page } from '@playwright/test';

const OWNER_EMAIL = process.env.E2E_OWNER_EMAIL;
const OWNER_PASSWORD = process.env.E2E_OWNER_PASSWORD;
const HAS_CREDS = Boolean(OWNER_EMAIL && OWNER_PASSWORD);
const NO_CREDS_MSG = 'E2E_OWNER_EMAIL / E2E_OWNER_PASSWORD no definidos';

async function loginOwner(page: Page) {
  await page.goto('/owner/login');
  await page.getByLabel('Email', { exact: true }).fill(OWNER_EMAIL!);
  await page.getByLabel('Contraseña', { exact: true }).fill(OWNER_PASSWORD!);
  await page.getByRole('button', { name: 'Ingresar al panel' }).click();
  await page.waitForURL(/\/owner\/dashboard/);
}

function h1(page: Page, name: string) {
  return page.getByRole('heading', { level: 1, name, exact: true });
}

test.describe('Panel owner (admin)', () => {
  test('HOME OWNER (auth)', async ({ page }) => {
    // Sin sesión: el layout owner redirige a /owner/login.
    await page.goto('/owner');
    await expect(page).toHaveURL(/\/owner\/login/);
    await expect(page.getByRole('heading', { name: 'Panel del propietario' })).toBeVisible();

    test.skip(!HAS_CREDS, NO_CREDS_MSG);
    await loginOwner(page);
    // Con sesión: /owner redirige a /owner/dashboard.
    await page.goto('/owner');
    await expect(page).toHaveURL(/\/owner\/dashboard$/);
  });

  test.describe('autenticado', () => {
    test.skip(!HAS_CREDS, NO_CREDS_MSG);

    test.beforeEach(async ({ page }) => {
      await loginOwner(page);
    });

    test('DASHBOARD OWNER (auth)', async ({ page }) => {
      await page.goto('/owner/dashboard');
      await expect(h1(page, 'Inicio')).toBeVisible();
      await expect(page.getByText('Estado general de la plataforma')).toBeVisible();
      await expect(page.getByRole('link', { name: 'Categorías' })).toBeVisible();
    });

    const detailPages: Array<[string, string, string, string]> = [
      ['DASHBOARD AGENDA (auth)', '/owner/dashboard/agenda', 'Agenda', 'Turnos reservados en toda la plataforma'],
      ['DASHBOARD CATÁLOGO (auth)', '/owner/dashboard/catalogo', 'Catálogo', 'Servicios y categorías publicados en la plataforma'],
      ['DASHBOARD CLIENTES (auth)', '/owner/dashboard/clientes', 'Clientes', 'Personas registradas como clientes en la plataforma'],
      ['DASHBOARD CONVERSACIONES (auth)', '/owner/dashboard/conversaciones', 'Conversaciones', 'Chats entre clientes y profesionales'],
      ['DASHBOARD INGRESOS (auth)', '/owner/dashboard/ingresos', 'Ingresos', 'Plan Pro+ y valor promedio del catálogo'],
      ['DASHBOARD PROFESIONALES (auth)', '/owner/dashboard/profesionales', 'Profesionales', 'Prestadores de servicio dados de alta en la plataforma'],
    ];

    for (const [feature, url, title, subtitle] of detailPages) {
      test(feature, async ({ page }) => {
        await page.goto(url);
        await expect(h1(page, title)).toBeVisible();
        await expect(page.getByText(subtitle)).toBeVisible();
      });
    }

    test('GESTIONAR CATEGORÍAS (auth)', async ({ page }) => {
      await page.goto('/owner/categorias');
      await expect(h1(page, 'Categorías')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Nueva categoría' })).toBeVisible();
      await expect(page.getByText('Cargando...')).toHaveCount(0);
    });

    test('CREAR/EDITAR/BORRAR CATEGORÍA (auth) (mutación)', async ({ page }) => {
      await page.goto('/owner/categorias');
      await page.getByRole('button', { name: 'Nueva categoría' }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: 'Nueva categoría' })).toBeVisible();
      await expect(dialog.getByPlaceholder('Nombre')).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'Subir archivo' })).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'URL' })).toBeVisible();
      // Guardar queda deshabilitado sin nombre; no se confirma.
      await expect(dialog.getByRole('button', { name: 'Guardar' })).toBeDisabled();
      await dialog.getByRole('button', { name: 'Cancelar' }).click();
      await expect(dialog).toBeHidden();
    });

    test('CREAR/EDITAR/BORRAR SUBCATEGORÍA (auth) (mutación)', async ({ page }) => {
      await page.goto('/owner/categorias');
      await expect(page.getByText('Cargando...')).toHaveCount(0);
      const empty = await page.getByText('No hay categorías todavía.').isVisible();
      test.skip(empty, 'Sin categorías: no hay subcategorías para mostrar');

      // Primer botón del primer card = expandir (chevron).
      const firstCard = page.locator('div.rounded-xl.overflow-hidden.border').first();
      await firstCard.locator('button').first().click();
      await page.getByRole('button', { name: 'Agregar subcategoría' }).first().click();

      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: 'Nueva subcategoría' })).toBeVisible();
      await expect(dialog.getByPlaceholder('Nombre')).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'Guardar' })).toBeDisabled();
      await dialog.getByRole('button', { name: 'Cancelar' }).click();
      await expect(dialog).toBeHidden();
    });

    test('REVISAR DOCUMENTACIÓN (auth)', async ({ page }) => {
      await page.goto('/owner/documentacion');
      await expect(h1(page, 'Documentación')).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Documentación de identidad (DNI)' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Registros de profesionales' })).toBeVisible();
    });

    test('APROBAR/RECHAZAR DOCUMENTACIÓN (auth) (mutación)', async ({ page }) => {
      const docsRes = page.waitForResponse((r) => r.url().includes('/api/owner/documentacion'));
      await page.goto('/owner/documentacion');
      await docsRes;
      const section = page.locator('div.mb-8').filter({
        has: page.getByRole('heading', { name: 'Documentación de identidad (DNI)' }),
      });
      await expect(section).toBeVisible();
      const empty = await section.getByText('No hay documentación pendiente.').isVisible();
      test.skip(empty, 'Sin documentación DNI pendiente');
      // Solo se verifica que los botones rendericen: un click dispara PATCH directo.
      await expect(section.getByRole('button', { name: 'Aprobar' }).first()).toBeVisible();
      await expect(section.getByRole('button', { name: 'Rechazar' }).first()).toBeVisible();
    });

    test('APROBAR/RECHAZAR PROFESIONAL (auth) (mutación)', async ({ page }) => {
      const profRes = page.waitForResponse((r) => r.url().includes('/api/owner/profesionales'));
      await page.goto('/owner/documentacion');
      await profRes;
      await expect(page.getByText('Cargando...')).toHaveCount(0);
      const empty = await page.getByText('No hay solicitudes pendientes.').isVisible();
      test.skip(empty, 'Sin solicitudes de profesionales pendientes');
      // Botones tras el h2 "Registros de profesionales": se toma el último par (sección final).
      await expect(page.getByRole('button', { name: 'Aprobar' }).last()).toBeVisible();
      await expect(page.getByRole('button', { name: 'Rechazar' }).last()).toBeVisible();
    });

    test('VER PETICIONES SUBCATEGORÍA (auth)', async ({ page }) => {
      await page.goto('/owner/peticiones');
      await expect(h1(page, 'Peticiones')).toBeVisible();
      await expect(page.getByText('Cargando...')).toHaveCount(0);
      await expect(page.getByText(/^Error:/)).toHaveCount(0);
    });

    test('RESOLVER PETICIÓN (auth) (mutación)', async ({ page }) => {
      await page.goto('/owner/peticiones');
      await expect(page.getByText('Cargando...')).toHaveCount(0);
      const empty = await page.getByText('Sin peticiones pendientes.').isVisible();
      test.skip(empty, 'Sin peticiones pendientes');
      // "Aceptar" solo abre el diálogo (sin request). "Rechazar" muta: no se toca.
      await expect(page.getByRole('button', { name: 'Rechazar' }).first()).toBeVisible();
      await page.getByRole('button', { name: 'Aceptar' }).first().click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: /^Aceptar/ })).toBeVisible();
      await expect(dialog.getByRole('combobox')).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'Solo resolver' })).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'Crear y resolver' })).toBeDisabled();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    });

    test('LISTAR USUARIOS (auth)', async ({ page }) => {
      await page.goto('/owner/usuarios');
      await expect(h1(page, 'Usuarios')).toBeVisible();
      for (const tab of ['Clientes', 'Profesionales', 'Admins', 'Archivados']) {
        await expect(page.getByRole('tab', { name: tab })).toBeVisible();
      }
      await expect(page.getByText('Cargando...')).toHaveCount(0);
      await expect(page.getByText(/^Error:/)).toHaveCount(0);
    });

    test('EDITAR USUARIO (auth) (mutación)', async ({ page }) => {
      await page.goto('/owner/usuarios');
      await expect(page.getByText('Cargando...')).toHaveCount(0);
      const editBtn = page.getByRole('tabpanel').getByRole('button', { name: 'Editar' }).first();
      test.skip((await editBtn.count()) === 0, 'Sin clientes activos para editar');
      await editBtn.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: 'Editar usuario' })).toBeVisible();
      await expect(dialog.getByLabel('Nombre')).toBeVisible();
      await expect(dialog.getByLabel('Email')).toBeVisible();
      await expect(dialog.getByLabel('Username')).toBeVisible();
      // No se guarda: se cierra con Cancelar.
      await dialog.getByRole('button', { name: 'Cancelar' }).click();
      await expect(dialog).toBeHidden();
    });

    test('ELIMINAR USUARIO (auth) (mutación)', async ({ page }) => {
      await page.goto('/owner/usuarios');
      await page.getByRole('tab', { name: 'Archivados' }).click();
      const panel = page.getByRole('tabpanel');
      await expect(panel.getByText('Cargando...')).toHaveCount(0);
      const deleteBtn = panel.getByRole('button', { name: 'Eliminar', exact: true }).first();
      test.skip((await deleteBtn.count()) === 0, 'Sin usuarios archivados para eliminar');
      // "Eliminar" solo cambia estado local y muestra "Confirmar"; no se confirma.
      await deleteBtn.click();
      await expect(panel.getByRole('button', { name: 'Confirmar' })).toBeVisible();
      await panel.getByRole('button', { name: 'Cancelar' }).click();
      await expect(panel.getByRole('button', { name: 'Confirmar' })).toHaveCount(0);
    });
  });
});
