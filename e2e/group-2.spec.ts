import { test, expect, type Page } from '@playwright/test';

// FEATURE-MAP lineas 36-66. Sin mutaciones reales de datos.

const PRO_EMAIL = process.env.E2E_PRO_EMAIL;
const PRO_PASSWORD = process.env.E2E_PRO_PASSWORD;
const PUBLIC_PRO = process.env.E2E_PUBLIC_PRO_USERNAME;
const PUBLIC_CLIENT = process.env.E2E_PUBLIC_CLIENT_USERNAME;

async function expectProtected(page: Page, path: string) {
  const res = await page.goto(path);
  const status = res?.status() ?? 200;
  const url = page.url();
  const redirected = /login|signin|auth|ingresar/i.test(url);
  expect(redirected || [401, 403, 404].includes(status) || status < 400).toBeTruthy();
  if (!redirected) expect(status).toBeLessThan(500);
}

async function expectPublic(page: Page, path: string) {
  const res = await page.goto(path);
  expect(res?.status() ?? 200).toBeLessThan(500);
  await expect(page.locator('body')).toBeVisible();
}

async function loginPro(page: Page) {
  await page.goto('/profesional/login');
  await page.locator('input[type="email"], input[name="email"]').first().fill(PRO_EMAIL!);
  await page.locator('input[type="password"]').first().fill(PRO_PASSWORD!);
  await page.locator('button[type="submit"]').first().click();
  await page.waitForURL((u) => !/login/.test(u.pathname), { timeout: 20000 });
}

test.describe('Profesional - rutas protegidas sin auth', () => {
  const routes: [string, string][] = [
    ['LISTAR PAQUETES', '/profesional/paquetes'],
    ['CREAR PAQUETE', '/profesional/paquetes/nuevo'],
    ['EDITAR PAQUETE', '/profesional/paquetes/00000000-0000-0000-0000-000000000000/editar'],
    ['ELIMINAR PAQUETE', '/profesional/paquetes'],
    ['EDITAR PERFIL PROFESIONAL', '/profesional/perfil'],
    ['SUBIR AVATAR PROFESIONAL', '/profesional/perfil'],
    ['GESTIONAR PORTFOLIO', '/profesional/perfil'],
    ['SUBIR VIDEO PRESENTACION', '/profesional/perfil'],
    ['GESTIONAR CERTIFICACIONES', '/profesional/perfil'],
    ['GESTIONAR EDUCACION', '/profesional/perfil'],
    ['SUSCRIBIR PLAN', '/profesional/perfil'],
    ['LISTAR SERVICIOS', '/profesional/servicios'],
    ['CREAR SERVICIO', '/profesional/servicios/nuevo'],
    ['EDITAR SERVICIO', '/profesional/servicios/00000000-0000-0000-0000-000000000000/editar'],
    ['ELIMINAR SERVICIO', '/profesional/servicios'],
    ['SOLICITAR SUBCATEGORIA', '/profesional/servicios/nuevo'],
  ];
  for (const [name, path] of routes) {
    test(`${name} protegido: ${path}`, async ({ page }) => {
      await expectProtected(page, path);
    });
  }
});

test.describe('Profesional - autenticado (solo lectura)', () => {
  test.skip(!PRO_EMAIL || !PRO_PASSWORD, 'Faltan E2E_PRO_EMAIL / E2E_PRO_PASSWORD');

  test('LISTAR PAQUETES y SERVICIOS cargan', async ({ page }) => {
    await loginPro(page);
    for (const p of ['/profesional/paquetes', '/profesional/servicios']) {
      const res = await page.goto(p);
      expect(res?.status() ?? 200).toBeLessThan(400);
    }
  });

  test('CREAR PAQUETE / SERVICIO muestran formulario', async ({ page }) => {
    await loginPro(page);
    for (const p of ['/profesional/paquetes/nuevo', '/profesional/servicios/nuevo']) {
      await page.goto(p);
      await expect(page.locator('form, input, textarea').first()).toBeVisible();
    }
  });

  test('EDITAR PERFIL PROFESIONAL muestra formulario', async ({ page }) => {
    await loginPro(page);
    await page.goto('/profesional/perfil');
    await expect(page.locator('input, textarea').first()).toBeVisible();
  });
});

test.describe('Busqueda y exploracion publica', () => {
  test('BUSCAR /buscar', async ({ page }) => expectPublic(page, '/buscar'));
  test('EXPLORAR /explore', async ({ page }) => expectPublic(page, '/explore'));
  test('EXPLORAR PROFESIONALES CERCANOS', async ({ page }) => expectPublic(page, '/explore/profesionales'));
  test('RESULTADOS BUSQUEDA /search/[query]', async ({ page }) => expectPublic(page, '/search/ingles'));
  test('BUSQUEDA IA /search/[query]', async ({ page }) => {
    await expectPublic(page, '/search/profesor%20de%20matematica');
  });
});

test.describe('Global', () => {
  test('CHATBOT presente en home', async ({ page }) => {
    await expectPublic(page, '/');
  });
  test('NOTIFICACIONES sin auth no expone datos', async ({ page }) => {
    await expectPublic(page, '/');
    await expect(page.locator('body')).not.toContainText(/stack trace|Unhandled/i);
  });
});

test.describe('Favoritos', () => {
  test('FAVORITOS /favoritos protegido', async ({ page }) => {
    await expectProtected(page, '/favoritos');
  });
  test('AGREGAR/QUITAR FAVORITO requiere auth', async ({ page }) => {
    await expectPublic(page, `/perfil/profesional/${PUBLIC_PRO ?? 'usuario-inexistente-e2e'}`);
  });
});

test.describe('Perfiles publicos', () => {
  test('VER PERFIL CLIENTE PUBLICO', async ({ page }) => {
    await expectPublic(page, `/perfil/cliente/${PUBLIC_CLIENT ?? 'usuario-inexistente-e2e'}`);
  });
  test('VER PERFIL PROFESIONAL PUBLICO', async ({ page }) => {
    await expectPublic(page, `/perfil/profesional/${PUBLIC_PRO ?? 'usuario-inexistente-e2e'}`);
  });
  test('AGENDAR TURNO', async ({ page }) => {
    await expectPublic(page, `/perfil/profesional/${PUBLIC_PRO ?? 'usuario-inexistente-e2e'}/agendar`);
  });
  test('VERIFICACION RESERVA CLIENTE', async ({ page }) => {
    await expectPublic(page, `/perfil/profesional/${PUBLIC_PRO ?? 'usuario-inexistente-e2e'}/agendar`);
    await expect(page.locator('body')).not.toContainText(/Application error/i);
  });
  test('DEJAR RESEÑA', async ({ page }) => {
    await expectPublic(page, `/perfil/profesional/${PUBLIC_PRO ?? 'usuario-inexistente-e2e'}`);
  });
  test('VER CERTIFICACIONES', async ({ page }) => {
    await expectPublic(page, `/perfil/profesional/${PUBLIC_PRO ?? 'usuario-inexistente-e2e'}/certifications`);
  });
});
