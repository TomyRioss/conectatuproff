/**
 * E2E — FEATURE-MAP secciones 4 (Autenticación y registro), 6 (Reserva de turnos), 7 (Configuración de cuenta).
 *
 * Variables de entorno requeridas (los tests que las necesitan se saltean si faltan):
 *   E2E_CLIENT_EMAIL / E2E_CLIENT_PASSWORD  -> cuenta cliente (login en /login)
 *   E2E_PRO_EMAIL / E2E_PRO_PASSWORD        -> cuenta profesional (login en /profesional/login)
 *   E2E_OWNER_EMAIL / E2E_OWNER_PASSWORD    -> cuenta owner (login en /owner/login) — opcional
 *   E2E_PRO_USERNAME                        -> username de un profesional activo con servicios con precio (default: zukkodev)
 *
 * Regla: la DB es solo lectura. Las filas (mutación) validan solo render + validación client-side,
 * nunca envían datos válidos que creen/actualicen/borren registros.
 */
import { test, expect, type Page } from '@playwright/test';

type Role = 'cliente' | 'profesional' | 'owner';

const CREDS: Record<Role, { email?: string; password?: string; path: string; button: string }> = {
  cliente: {
    email: process.env.E2E_CLIENT_EMAIL,
    password: process.env.E2E_CLIENT_PASSWORD,
    path: '/login',
    button: 'Ingresar',
  },
  profesional: {
    email: process.env.E2E_PRO_EMAIL,
    password: process.env.E2E_PRO_PASSWORD,
    path: '/profesional/login',
    button: 'Ingresar',
  },
  owner: {
    email: process.env.E2E_OWNER_EMAIL,
    password: process.env.E2E_OWNER_PASSWORD,
    path: '/owner/login',
    button: 'Ingresar al panel',
  },
};

const PRO_USERNAME = process.env.E2E_PRO_USERNAME || 'zukkodev';
const AGENDAR_URL = `/perfil/profesional/${PRO_USERNAME}/agendar`;

function hasCreds(role: Role) {
  return Boolean(CREDS[role].email && CREDS[role].password);
}

function skipWithoutCreds(role: Role) {
  test.skip(!hasCreds(role), `Faltan credenciales E2E para rol ${role}`);
}

async function login(page: Page, role: Role) {
  const c = CREDS[role];
  await page.goto(c.path);
  await page.getByLabel('Email').fill(c.email!);
  await page.locator('input#password').fill(c.password!);
  await page.getByRole('button', { name: c.button, exact: true }).click();
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 20_000 });
}

/** Registra requests a un path de API para verificar que la validación es client-side. */
function trackRequests(page: Page, pathFragment: string) {
  const hits: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes(pathFragment) && req.method() !== 'GET') hits.push(req.url());
  });
  return hits;
}

function isDesktop(page: Page) {
  return (page.viewportSize()?.width ?? 0) >= 1024;
}

/* ───────────────────────── 4. Autenticación y registro ───────────────────────── */

test.describe('4. Autenticación y registro', () => {
  test('LOGIN CLIENTE', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Bienvenido de vuelta' })).toBeVisible();

    // Validación client-side (zod): submit vacío muestra errores.
    await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
    await expect(page.getByText('Email inválido')).toBeVisible();
    await expect(page.getByText('Mínimo 8 caracteres', { exact: true })).toBeVisible();

    if (!hasCreds('cliente')) {
      test.info().annotations.push({ type: 'skip-parcial', description: 'Sin E2E_CLIENT_*: login real no probado' });
      return;
    }
    await login(page, 'cliente');
    await expect(page).not.toHaveURL(/\/login/);
  });

  test('LOGIN CON GOOGLE', async ({ page }) => {
    await page.goto('/login');
    const google = page.getByRole('button', { name: 'Continuar con Google' });
    await expect(google).toBeVisible();
    await expect(google).toBeEnabled();
  });

  test('LOGIN PROFESIONAL', async ({ page }) => {
    await page.goto('/profesional/login');
    await expect(page.getByRole('heading', { name: 'Acceso profesionales' })).toBeVisible();

    await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
    await expect(page.getByText('Email inválido')).toBeVisible();

    if (!hasCreds('profesional')) {
      test.info().annotations.push({ type: 'skip-parcial', description: 'Sin E2E_PRO_*: login real no probado' });
      return;
    }
    await login(page, 'profesional');
    await expect(page).not.toHaveURL(/\/profesional\/login/);
  });

  test('LINK REGISTRO PROFESIONAL', async ({ page }) => {
    await page.goto('/profesional/login');
    await page.getByRole('link', { name: 'Registrate como profesional' }).click();
    await expect(page).toHaveURL(/\/profesional\/register/);
    await expect(page.getByRole('heading', { name: 'Registro Profesional' })).toBeVisible();
  });

  test('LOGIN OWNER', async ({ page }) => {
    await page.goto('/owner/login');
    await expect(page.getByRole('heading', { name: 'Panel del propietario' })).toBeVisible();

    await page.getByRole('button', { name: 'Ingresar al panel' }).click();
    await expect(page.getByText('Email inválido')).toBeVisible();

    if (!hasCreds('owner')) {
      test.info().annotations.push({ type: 'skip-parcial', description: 'Sin E2E_OWNER_*: login real no probado' });
      return;
    }
    await login(page, 'owner');
    await expect(page).toHaveURL(/\/owner/);
  });

  test('ELEGIR TIPO REGISTRO', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: 'Crear cuenta' })).toBeVisible();
    await expect(page.getByText(/Paso 1 de 4/)).toBeVisible();
    // Alternativa profesional desde el header.
    const proLink = page.getByRole('link', { name: 'Registrate acá' });
    await expect(proLink).toHaveAttribute('href', '/profesional/register');
  });

  test('REGISTRAR CLIENTE (mutación)', async ({ page }) => {
    const posts = trackRequests(page, '/api/register/cliente');
    await page.goto('/register');
    await expect(page.getByLabel('Nombre', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Apellido')).toBeVisible();
    await expect(page.getByLabel('Nombre de usuario')).toBeVisible();

    // Paso 1 vacío -> trigger() de react-hook-form valida client-side, no avanza.
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByText('Requerido').first()).toBeVisible();
    await expect(page.getByText('Mínimo 3 caracteres')).toBeVisible();
    await expect(page.getByText(/Paso 1 de 4/)).toBeVisible();
    expect(posts).toHaveLength(0);
  });

  test('REGISTRAR CLIENTE (VISTA DEDICADA) (mutación)', async ({ page }) => {
    await page.goto('/register/cliente');
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByRole('heading', { name: 'Crear cuenta' })).toBeVisible();
  });

  test('REGISTRAR PROFESIONAL (mutación)', async ({ page }) => {
    const posts = trackRequests(page, '/api/register/profesional');
    await page.goto('/register/profesional');
    await expect(page).toHaveURL(/\/profesional\/register/);
    await expect(page.getByRole('heading', { name: 'Registro Profesional' })).toBeVisible();

    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByText('Requerido').first()).toBeVisible();
    await expect(page.getByText('Email inválido')).toBeVisible();
    await expect(page.getByText(/Paso 1 de 2/)).toBeVisible();
    expect(posts).toHaveLength(0);
  });

  test('REGISTRAR PROFESIONAL (ALT) (mutación)', async ({ page }) => {
    const posts = trackRequests(page, '/api/register/profesional');
    await page.goto('/profesional/register');
    await expect(page.getByRole('heading', { name: 'Registro Profesional' })).toBeVisible();
    await expect(page.getByLabel('Nombre de usuario')).toBeVisible();

    // Paso 1 incompleto -> zod (trigger) marca errores client-side. El refine de
    // contraseñas solo corre cuando el resto del objeto es válido, por eso se valida "Requerido".
    await page.getByPlaceholder('Mínimo 8 caracteres').fill('abcdefgh1');
    await page.getByPlaceholder('Repetí tu contraseña').fill('distinta99');
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByText('Requerido').first()).toBeVisible();
    expect(posts).toHaveLength(0);
  });

  test('VALIDAR USERNAME DISPONIBLE', async ({ page }) => {
    await page.goto('/register');
    const input = page.getByLabel('Nombre de usuario');

    // Username existente (GET de solo lectura).
    await input.fill(PRO_USERNAME);
    await expect(page.getByText('✗ Usuario no disponible')).toBeVisible({ timeout: 10_000 });

    // Username improbable -> disponible.
    await input.fill(`e2e_libre_${Date.now()}`);
    await expect(page.getByText('✓ Usuario disponible')).toBeVisible({ timeout: 10_000 });
  });

  test('COMPLETAR REGISTRO GOOGLE (auth) (mutación)', async ({ page }) => {
    // Sin sesión Google pendiente el formulario no se puede renderizar; se valida el guard.
    await page.goto('/register/completar');
    await expect(page).toHaveURL(/\/login/, { timeout: 15_000 });
  });

  test('CUENTA PENDIENTE APROBACIÓN (auth)', async ({ page }) => {
    await page.goto('/pendiente');
    await expect(page.getByRole('heading', { name: 'Tu registro está en revisión' })).toBeVisible();
    await expect(page.getByText('24–48 horas')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/');
  });

  test('ONBOARDING PROFESIONAL (auth) (mutación)', async ({ page }) => {
    // Wizard muta DB en cada paso; se valida solo el guard de autenticación.
    await page.goto('/profesional/onboarding');
    await expect(page).toHaveURL(/\/login/);
  });

  test('CERRAR SESIÓN (auth)', async ({ page }) => {
    skipWithoutCreds('profesional');
    await login(page, 'profesional');
    await page.goto('/');

    if (isDesktop(page)) {
      await page.getByRole('button', { name: 'Menú de usuario' }).click();
      await page.getByRole('menuitem', { name: 'Cerrar sesión' }).click();
    } else {
      await page.getByRole('button', { name: 'Menú', exact: true }).click();
      await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    }

    // Navbar anónimo (visible en mobile y desktop): link "Profesional" + CTA "Busca ahora".
    const nav = page.getByRole('navigation').first();
    await expect(nav.getByRole('link', { name: 'Profesional', exact: true })).toHaveAttribute('href', '/profesional/register', { timeout: 15_000 });
    await expect(nav.getByRole('link', { name: 'Busca ahora' })).toBeVisible();
    await page.goto('/configuracion');
    await expect(page).toHaveURL(/\/login/);
  });
});

/* ───────────────────────── 6. Reserva de turnos ───────────────────────── */

/** Paso 1 -> elige el primer servicio con precio y avanza al paso 2. Devuelve false si no hay. */
async function goToDateStep(page: Page): Promise<boolean> {
  await page.goto(AGENDAR_URL);
  await expect(page.getByRole('heading', { name: 'Seleccionar servicio' })).toBeVisible();
  const services = page.getByRole('group', { name: 'Servicios disponibles' }).getByRole('button');
  const count = await services.count();
  const continuar = page.getByRole('button', { name: 'Continuar' });
  for (let i = 0; i < count; i++) {
    await services.nth(i).click();
    if (await continuar.isEnabled()) {
      await continuar.click();
      await expect(page.getByRole('heading', { name: 'Elegí día y horario' })).toBeVisible();
      return true;
    }
  }
  return false;
}

/** Paso 2 -> elige el primer día y horario disponibles (mes actual y siguiente). */
async function pickSlot(page: Page): Promise<boolean> {
  for (let month = 0; month < 2; month++) {
    await expect(page.getByText('Cargando disponibilidad...')).toBeHidden({ timeout: 15_000 });
    const days = page.getByRole('button', { name: /^\d{1,2}$/ });
    const total = await days.count();
    for (let i = 0; i < total; i++) {
      const day = days.nth(i);
      if (!(await day.isEnabled())) continue;
      await day.click();
      await expect(page.getByText('Cargando horarios...')).toBeHidden({ timeout: 15_000 });
      const slot = page.getByRole('button', { name: /^\d{2}:\d{2}$/ }).first();
      if (await slot.count()) {
        await slot.click();
        return true;
      }
    }
    await page.getByRole('button', { name: 'Mes siguiente' }).click();
  }
  return false;
}

test.describe('6. Reserva de turnos (agendar)', () => {
  test('ABRIR WIZARD RESERVA (auth)', async ({ page }) => {
    // Sin sesión -> redirect a login con callbackUrl.
    await page.goto(AGENDAR_URL);
    await expect(page).toHaveURL(/\/login\?callbackUrl=/);

    skipWithoutCreds('cliente');
    await login(page, 'cliente');
    await page.goto(AGENDAR_URL);
    await expect(page.getByText('Reservá tu cita')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Seleccionar servicio' })).toBeVisible();
  });

  test('VER DISPONIBILIDAD MENSUAL', async ({ page }) => {
    skipWithoutCreds('cliente');
    await login(page, 'cliente');
    const ok = await goToDateStep(page);
    test.skip(!ok, `${PRO_USERNAME} no tiene servicios con precio`);

    await expect(page.getByText('Elegí un día')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Mes anterior' })).toBeDisabled();
    const monthLabel = page.getByText(/^(Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre) \d{4}$/);
    const before = await monthLabel.textContent();
    await page.getByRole('button', { name: 'Mes siguiente' }).click();
    await expect(monthLabel).not.toHaveText(before ?? '');
    await expect(page.getByRole('button', { name: 'Mes anterior' })).toBeEnabled();
  });

  test('ELEGIR HORARIO', async ({ page }) => {
    skipWithoutCreds('cliente');
    await login(page, 'cliente');
    const ok = await goToDateStep(page);
    test.skip(!ok, `${PRO_USERNAME} no tiene servicios con precio`);

    const continuar = page.getByRole('button', { name: 'Continuar' });
    await expect(continuar).toBeDisabled();
    const picked = await pickSlot(page);
    test.skip(!picked, 'Sin horarios disponibles en 2 meses');
    await expect(continuar).toBeEnabled();
  });

  test('VERIFICACIÓN CLIENTE RESERVA (auth) (mutación)', async ({ page }) => {
    skipWithoutCreds('cliente');
    const writes = trackRequests(page, '/api/cliente/');
    await login(page, 'cliente');
    const ok = await goToDateStep(page);
    test.skip(!ok, `${PRO_USERNAME} no tiene servicios con precio`);
    const picked = await pickSlot(page);
    test.skip(!picked, 'Sin horarios disponibles en 2 meses');
    await page.getByRole('button', { name: 'Continuar' }).click();

    await expect(page.getByRole('heading', { name: 'Verificación del cliente' })).toBeVisible();
    const dni = page.getByLabel('DNI');
    await dni.fill('');
    await page.getByRole('button', { name: 'Continuar' }).click();
    // Validación regex client-side, antes de cualquier fetch.
    await expect(page.getByRole('alert').filter({ hasText: 'Ingresá un DNI válido de 7 u 8 números.' })).toBeVisible();
    await expect(dni).toHaveAttribute('aria-invalid', 'true');
    expect(writes).toHaveLength(0);
  });

  test('CONFIRMAR CITA (auth) (mutación)', async () => {
    // El paso 4 solo se alcanza guardando DNI/fotos (PATCH/POST) y "Confirmar cita" crea la cita (POST /api/citas).
    test.skip(true, 'mutación — sin permiso de escritura en DB');
  });

  test('PROFESIONAL BLOQUEADO MODAL', async ({ page }) => {
    skipWithoutCreds('profesional');
    await login(page, 'profesional');
    await page.goto(AGENDAR_URL);
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Necesitás una cuenta de cliente' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Cambiar a modo cliente' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Volver al perfil' }).click();
    await expect(page).toHaveURL(new RegExp(`/perfil/profesional/${PRO_USERNAME}$`));
  });
});

/* ───────────────────────── 7. Configuración de cuenta ───────────────────────── */

test.describe('7. Configuración de cuenta', () => {
  test.beforeEach(async ({ page }) => {
    skipWithoutCreds('profesional');
    await login(page, 'profesional');
  });

  async function openConfig(page: Page) {
    await page.goto('/configuracion');
    await expect(page.getByRole('heading', { name: 'Configuración' })).toBeVisible();
    await expect(page.getByText('Cargando...')).toBeHidden({ timeout: 15_000 });
  }

  test('VER CONFIGURACIÓN (auth)', async ({ page }) => {
    await openConfig(page);
    await expect(page.getByText('Contraseña', { exact: true })).toBeVisible();
    await expect(page.getByText('Documentación (DNI)')).toBeVisible();
    await expect(page.getByText(/^(Sin enviar|En revisión|Verificado|Rechazado)$/)).toBeVisible();
  });

  test('EDITAR CONFIGURACIÓN (auth) (mutación)', async ({ page }) => {
    const writes = trackRequests(page, '/api/configuracion/password');
    await openConfig(page);
    await page.getByLabel('Nueva contraseña', { exact: true }).fill('corta');
    await page.getByRole('button', { name: 'Guardar contraseña' }).click();
    await expect(page.getByText('La nueva contraseña necesita mínimo 8 caracteres')).toBeVisible();
    expect(writes).toHaveLength(0);
  });

  test('CAMBIAR CONTRASEÑA (auth) (mutación)', async ({ page }) => {
    const writes = trackRequests(page, '/api/configuracion/password');
    await openConfig(page);
    await expect(page.getByLabel('Nueva contraseña', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Repetir nueva contraseña')).toBeVisible();
    await page.getByLabel('Nueva contraseña', { exact: true }).fill('nuevaClave123');
    await page.getByLabel('Repetir nueva contraseña').fill('otraClave456');
    await page.getByRole('button', { name: 'Guardar contraseña' }).click();
    await expect(page.getByText('Las contraseñas no coinciden')).toBeVisible();
    expect(writes).toHaveLength(0);
  });

  test('SUBIR DNI (auth) (mutación)', async ({ page }) => {
    const writes = trackRequests(page, '/api/configuracion/dni');
    await openConfig(page);
    const send = page.getByRole('button', { name: 'Enviar documentación' });
    if (!(await send.count())) {
      // DNI en revisión o aprobado: no hay formulario, solo estado.
      await expect(
        page.getByText(/Tu identidad ya fue verificada\.|Recibimos tu documentación\./)
      ).toBeVisible();
      return;
    }
    await expect(page.getByLabel('Foto del frente')).toBeVisible();
    await expect(page.getByLabel('Foto del dorso')).toBeVisible();
    await send.click();
    await expect(page.getByText('Subí ambas fotos del DNI (frente y dorso)')).toBeVisible();
    expect(writes).toHaveLength(0);
  });
});
