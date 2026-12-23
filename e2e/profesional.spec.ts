/**
 * E2E — FEATURE-MAP secciones 8 (Área profesional — Perfil), 9 (Servicios y paquetes),
 * 10 (Agenda) y 11 (Mensajes y notificaciones).
 *
 * Variables de entorno requeridas (si faltan, todos los tests se saltean):
 *   E2E_PRO_EMAIL     -> email de una cuenta PROFESIONAL verificada (login en /profesional/login)
 *   E2E_PRO_PASSWORD  -> contraseña de esa cuenta
 *
 * Regla: la DB es solo lectura. Las filas (mutación) solo verifican que el
 * editor / diálogo / formulario se abre y renderiza. Nunca se hace click en
 * guardar / publicar / enviar / eliminar / subir / sincronizar.
 * Red de seguridad: toda request no-GET a /api/** (excepto /api/auth/**, usado
 * por el login) se aborta en el navegador. Esto es necesario porque el
 * ServiceWizard hace autosave de borradores (POST/PATCH) al montar/editar.
 *
 * Tests dependientes de datos (servicios, paquetes, citas, conversaciones,
 * video, Google Calendar) se saltean con motivo explícito si no hay datos.
 */
import { test, expect, type Page } from '@playwright/test';

const EMAIL = process.env.E2E_PRO_EMAIL;
const PASSWORD = process.env.E2E_PRO_PASSWORD;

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

async function settle(page: Page) {
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
}

function isMobile(page: Page) {
  return (page.viewportSize()?.width ?? 1280) < 1024;
}

/** /profesional/perfil redirige a /profesional/dashboard/perfil/[username]. */
async function gotoOwnDashboard(page: Page) {
  await page.goto('/profesional/perfil');
  await page.waitForURL(/\/profesional\/dashboard\/perfil\/[^/]+$/);
  await settle(page);
}

function formacionSection(page: Page, heading: 'Educación' | 'Certificaciones') {
  return page.locator('section').filter({ has: page.getByRole('heading', { name: heading, level: 2 }) });
}

/** En mobile la campana/mensajes del navbar están dentro del menú hamburguesa. */
async function openMobileMenuIfNeeded(page: Page) {
  if (isMobile(page)) await page.getByRole('button', { name: 'Menú' }).click();
}

test.describe('Área profesional', () => {
  test.skip(!EMAIL || !PASSWORD, 'Faltan E2E_PRO_EMAIL / E2E_PRO_PASSWORD');

  test.beforeEach(async ({ page }) => {
    await blockWrites(page);
    await login(page);
  });

  // ── 8. Perfil ────────────────────────────────────────────────────────────

  test.describe('Perfil', () => {
    test('VER DASHBOARD PERFIL PROFESIONAL', async ({ page }) => {
      await gotoOwnDashboard(page);
      const username = new URL(page.url()).pathname.split('/').pop()!;
      await page.goto(`/profesional/dashboard/perfil/${username}`);
      await expect(page).toHaveURL(new RegExp(`/profesional/dashboard/perfil/${username}$`));
      await expect(page.getByText(`@${username}`).first()).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Acerca de' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Mis publicaciones' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Video de introducción' })).toBeVisible();
      await expect(page.getByRole('button', { name: /Mis citas agendadas/ })).toBeVisible();
    });

    test('VER MI PERFIL PROFESIONAL', async ({ page }) => {
      await gotoOwnDashboard(page);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Vista previa' })).toHaveAttribute('href', /\/perfil\/profesional\//);
      await expect(page.getByRole('button', { name: 'Compartir' })).toBeVisible();
    });

    test('EDITAR HEADER PERFIL', async ({ page }) => {
      // (mutación) — solo abre el diálogo; no se guarda.
      await gotoOwnDashboard(page);
      await page.getByRole('button', { name: 'Editar nombre' }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: 'Editar perfil' })).toBeVisible();
      await expect(dialog.getByLabel('Nombre')).toBeVisible();
      await expect(dialog.getByLabel('Apellido')).toBeVisible();
      // Regresión mojibake: tildes correctas.
      await expect(dialog.getByText('Ubicación', { exact: true })).toBeVisible();
      await expect(dialog.getByText('Teléfono', { exact: true })).toBeVisible();
      await expect(dialog.getByText('Biografía', { exact: true })).toBeVisible();
      await expect(dialog.getByText(/[ÃÂ]/)).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    });

    test('SUBIR AVATAR PROFESIONAL', async ({ page }) => {
      // (mutación) — solo abre el menú de foto; no se sube ni recorta.
      await gotoOwnDashboard(page);
      await page.getByRole('button', { name: 'Cambiar foto' }).first().click();
      await expect(page.getByRole('menuitem', { name: 'Subir imagen' })).toBeVisible();
      await expect(page.getByRole('menuitem', { name: 'Editar' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('input[type="file"][accept="image/jpeg,image/png,image/webp"]').first()).toBeAttached();
    });

    test('EDITAR SOBRE MÍ', async ({ page }) => {
      // (mutación) — solo abre el editor; no se guarda.
      await gotoOwnDashboard(page);
      await page.getByRole('button', { name: 'Editar biografía' }).click();
      await expect(page.getByText('Agrega detalles sobre tu experiencia')).toBeVisible();
      await expect(page.locator('textarea').first()).toBeVisible();
      await expect(page.getByText(/\d+\/\d+ Caracteres/)).toBeVisible();
      await expect(page.getByRole('button', { name: 'Guardar', exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Cancelar', exact: true })).toBeVisible();
    });

    test('SUBIR VIDEO INTRO', async ({ page }) => {
      // (mutación) — solo verifica el botón y el input; no se sube video.
      await gotoOwnDashboard(page);
      const add = page.getByRole('button', { name: 'Agregar video de introducción' });
      test.skip((await add.count()) === 0, 'La cuenta ya tiene video de introducción');
      await expect(add).toBeVisible();
      await expect(page.locator('input[type="file"][accept="video/mp4,video/webm,video/quicktime"]')).toBeAttached();
    });

    test('BORRAR VIDEO INTRO', async ({ page }) => {
      // (mutación) — solo verifica que el botón existe; no se hace click.
      await gotoOwnDashboard(page);
      const del = page.getByRole('button', { name: 'Eliminar video' });
      test.skip((await del.count()) === 0, 'La cuenta no tiene video de introducción');
      await expect(del).toBeVisible();
      await expect(page.getByRole('button', { name: 'Reproducir video de introducción' })).toBeVisible();
    });

    test('CREAR CERTIFICACIÓN', async ({ page }) => {
      // (mutación) — solo abre el formulario; no se guarda.
      await gotoOwnDashboard(page);
      const section = formacionSection(page, 'Certificaciones');
      await section.getByRole('button', { name: 'Añadir nuevo' }).click();
      await expect(section.getByRole('heading', { name: 'Nueva certificación' })).toBeVisible();
      await section.getByRole('button', { name: 'Cerrar' }).click();
      await expect(section.getByRole('heading', { name: 'Nueva certificación' })).toBeHidden();
    });

    test('EDITAR/BORRAR CERTIFICACIÓN', async ({ page }) => {
      // (mutación) — abre el menú y el form de edición; nunca "Eliminar" ni guardar.
      await gotoOwnDashboard(page);
      const section = formacionSection(page, 'Certificaciones');
      const opts = section.getByRole('button', { name: 'Opciones' }).first();
      test.skip((await opts.count()) === 0, 'La cuenta no tiene certificaciones');
      await opts.click();
      await expect(page.getByRole('menuitem', { name: 'Eliminar' })).toBeVisible();
      await page.getByRole('menuitem', { name: 'Editar' }).click();
      await expect(section.getByRole('heading', { name: 'Editar certificación' })).toBeVisible();
    });

    test('CREAR EDUCACIÓN', async ({ page }) => {
      // (mutación) — solo abre el formulario; no se guarda.
      await gotoOwnDashboard(page);
      const section = formacionSection(page, 'Educación');
      await section.getByRole('button', { name: 'Añadir nuevo' }).click();
      await expect(section.getByRole('heading', { name: 'Nueva educación' })).toBeVisible();
      await section.getByRole('button', { name: 'Cerrar' }).click();
      await expect(section.getByRole('heading', { name: 'Nueva educación' })).toBeHidden();
    });

    test('EDITAR/BORRAR EDUCACIÓN', async ({ page }) => {
      // (mutación) — abre el menú y el form de edición; nunca "Eliminar" ni guardar.
      await gotoOwnDashboard(page);
      const section = formacionSection(page, 'Educación');
      const opts = section.getByRole('button', { name: 'Opciones' }).first();
      test.skip((await opts.count()) === 0, 'La cuenta no tiene educación cargada');
      await opts.click();
      await expect(page.getByRole('menuitem', { name: 'Eliminar' })).toBeVisible();
      await page.getByRole('menuitem', { name: 'Editar' }).click();
      await expect(section.getByRole('heading', { name: 'Editar educación' })).toBeVisible();
    });

    test('CREAR ITEM PORTFOLIO', async ({ page }) => {
      // (mutación) — solo abre el diálogo; no se publica.
      await gotoOwnDashboard(page);
      await page.getByRole('region', { name: 'Mis publicaciones' }).getByRole('button', { name: 'Nueva publicación' }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: 'Nueva publicación', exact: true })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    });

    test('EDITAR/BORRAR ITEM PORTFOLIO', async ({ page }) => {
      // (mutación) — abre el menú y el diálogo de edición; nunca "Eliminar" ni guardar.
      await gotoOwnDashboard(page);
      const region = page.getByRole('region', { name: 'Mis publicaciones' });
      await expect(region.getByRole('status', { name: 'Cargando publicaciones' })).toBeHidden({ timeout: 15_000 });
      const opts = region.getByRole('button', { name: 'Opciones' }).first();
      test.skip((await opts.count()) === 0, 'La cuenta no tiene publicaciones de portfolio');
      await opts.click();
      await expect(page.getByRole('menuitem', { name: 'Eliminar' })).toBeVisible();
      await page.getByRole('menuitem', { name: 'Editar' }).click();
      await expect(page.getByRole('dialog').getByRole('heading', { name: 'Editar publicación' })).toBeVisible();
      await page.keyboard.press('Escape');
    });

    test('MEJORAR PLAN', async () => {
      // UpgradePlanDialog está montado en Navbar, pero el ítem "Mejora tu plan" está
      // oculto ("ponytail: oculto temporalmente a pedido"): no hay UI que lo abra.
      test.skip(true, 'Trigger del diálogo "Mejorá tu plan" oculto en Navbar — no alcanzable desde la UI');
    });
  });

  // ── 9. Servicios y paquetes ──────────────────────────────────────────────

  test.describe('Servicios y paquetes', () => {
    test('LISTAR MIS SERVICIOS', async ({ page }) => {
      await page.goto('/profesional/servicios');
      await expect(page.getByRole('heading', { name: 'Servicios', level: 1 })).toBeVisible();
      for (const tab of [/^ACTIVO/, /^BORRADOR/, /^PAUSADO/]) {
        await expect(page.getByRole('button', { name: tab })).toBeVisible();
      }
      await expect(page.getByRole('link', { name: 'Nuevo servicio' })).toHaveAttribute('href', '/profesional/servicios/nuevo');
    });

    test('CREAR SERVICIO WIZARD', async ({ page }) => {
      // (mutación) — solo renderiza el paso 1; no se escribe (evita autosave) ni se publica.
      await page.goto('/profesional/servicios/nuevo');
      await expect(page.getByRole('heading', { name: '¿Cómo se llama tu servicio?' })).toBeVisible();
      await expect(page.getByLabel('Nombre del servicio')).toBeVisible();
      await expect(page.getByPlaceholder('Ej: Manicura profesional a domicilio')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Continuar' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Cancelar' })).toBeVisible();
    });

    test('SUBIR MEDIA SERVICIO', async ({ page }) => {
      // (mutación) — navega el wizard de un servicio existente hasta el paso galería
      // (sin modificar campos) y verifica los inputs de archivo; no se sube nada.
      // El autosave del wizard queda abortado por blockWrites().
      await page.goto('/profesional/servicios');
      const row = page.getByTestId('manage-service').first();
      test.skip((await row.count()) === 0, 'La cuenta no tiene servicios activos');
      const title = await row.getByRole('heading', { level: 3 }).innerText();
      await row.getByRole('link', { name: `Editar ${title}`, exact: true }).click();
      await page.waitForURL(/\/profesional\/servicios\/[^/]+\/editar$/);
      const galeria = page.getByRole('heading', { name: 'Mostrá tu trabajo!' });
      for (let i = 0; i < 4 && !(await galeria.isVisible()); i++) {
        await page.getByRole('button', { name: 'Continuar' }).click();
      }
      await expect(galeria).toBeVisible();
      await expect(page.getByText('Fotos de tus trabajos (opcional, hasta 5)')).toBeVisible();
      await expect(page.getByText('Video breve (opcional)')).toBeVisible();
      await expect(page.locator('input[type="file"]').first()).toBeAttached();
    });

    test('EDITAR SERVICIO', async ({ page }) => {
      // (mutación) — solo abre el editor; no se guarda. Autosave abortado por blockWrites().
      await page.goto('/profesional/servicios');
      const row = page.getByTestId('manage-service').first();
      test.skip((await row.count()) === 0, 'La cuenta no tiene servicios activos');
      const title = await row.getByRole('heading', { level: 3 }).innerText();
      await row.getByRole('link', { name: `Editar ${title}`, exact: true }).click();
      await page.waitForURL(/\/profesional\/servicios\/[^/]+\/editar$/);
      await expect(page.getByRole('heading', { name: '¿Cómo se llama tu servicio?' })).toBeVisible();
      await expect(page.getByLabel('Nombre del servicio')).not.toHaveValue('');
    });

    test('BORRAR SERVICIO', async ({ page }) => {
      // (mutación) — abre el diálogo de eliminar y lo cancela; nunca se confirma.
      await page.goto('/profesional/servicios');
      const row = page.getByTestId('manage-service').first();
      test.skip((await row.count()) === 0, 'La cuenta no tiene servicios activos');
      const title = await row.getByRole('heading', { level: 3 }).innerText();
      await expect(
        row
          .getByRole('button', { name: `Pausar ${title}`, exact: true })
          .or(row.getByRole('button', { name: `Activar ${title}`, exact: true }))
      ).toBeVisible();
      await row.getByRole('button', { name: `Eliminar ${title}`, exact: true }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: `¿Eliminar “${title}”?`, exact: true })).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'Eliminar servicio' })).toBeVisible();
      await dialog.getByRole('button', { name: 'Cancelar' }).click();
      await expect(dialog).toBeHidden();
      await expect(row).toBeVisible();
    });

    test('LISTAR PAQUETES', async ({ page }) => {
      await page.goto('/profesional/paquetes');
      await expect(page.getByRole('heading', { name: 'Paquetes', level: 1 })).toBeVisible();
      await expect(page.getByRole('link', { name: '+ Nuevo paquete' })).toHaveAttribute('href', '/profesional/paquetes/nuevo');
      await expect(page.getByText('Cargando...')).toBeHidden({ timeout: 15_000 });
    });

    test('CREAR PAQUETE', async ({ page }) => {
      // (mutación) — solo renderiza el formulario; no se envía.
      await page.goto('/profesional/paquetes/nuevo');
      await expect(page.getByRole('heading', { name: 'Nuevo paquete', level: 1 })).toBeVisible();
      await expect(page.getByLabel('Nombre')).toBeVisible();
      await expect(page.getByLabel('Cantidad de sesiones')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Crear paquete' })).toBeVisible();
    });

    test('EDITAR PAQUETE', async ({ page }) => {
      // (mutación) — solo abre el formulario de edición; no se guarda.
      await page.goto('/profesional/paquetes');
      await expect(page.getByText('Cargando...')).toBeHidden({ timeout: 15_000 });
      const edit = page.getByRole('link', { name: 'Editar' }).first();
      test.skip((await edit.count()) === 0, 'La cuenta no tiene paquetes');
      await edit.click();
      await page.waitForURL(/\/profesional\/paquetes\/[^/]+\/editar$/);
      await expect(page.getByRole('heading', { name: 'Editar paquete', level: 1 })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Guardar cambios' })).toBeVisible();
    });

    test('BORRAR/TOGGLE PAQUETE', async ({ page }) => {
      // (mutación) — abre el diálogo de eliminar y lo cancela; el toggle no se clickea.
      await page.goto('/profesional/paquetes');
      await expect(page.getByText('Cargando...')).toBeHidden({ timeout: 15_000 });
      const del = page.locator('button[title="Eliminar"]').first();
      test.skip((await del.count()) === 0, 'La cuenta no tiene paquetes');
      await expect(page.locator('button[title="Desactivar"], button[title="Activar"]').first()).toBeVisible();
      await del.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading', { name: 'Eliminar paquete' })).toBeVisible();
      await dialog.getByRole('button', { name: 'Cancelar' }).click();
      await expect(dialog).toBeHidden();
    });
  });

  // ── 10. Agenda ───────────────────────────────────────────────────────────

  test.describe('Agenda', () => {
    async function openDayModal(page: Page) {
      await page.goto('/profesional/agenda');
      const today = page.locator('div.grid-cols-7 > button.ring-2');
      const anyDay = page.locator('div.grid-cols-7 > button').first();
      await expect(anyDay).toBeVisible({ timeout: 15_000 });
      await ((await today.count()) > 0 ? today.first() : anyDay).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      return dialog;
    }

    async function openCitasPanel(page: Page) {
      await page.goto('/profesional/agenda');
      await page.getByRole('button', { name: /Mis citas agendadas/ }).click();
      await expect(page.getByText('Cargando citas...')).toBeHidden({ timeout: 15_000 });
    }

    test('VER AGENDA', async ({ page }) => {
      await page.goto('/profesional/agenda');
      await expect(page.getByRole('heading', { name: 'Agenda', level: 1 })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Mes anterior' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Mes siguiente' })).toBeVisible();
      await expect(page.locator('div.grid-cols-7 > button').first()).toBeVisible({ timeout: 15_000 });
    });

    test('VER CITAS DEL PANEL', async ({ page }) => {
      await openCitasPanel(page);
      await expect(
        page.getByText('Próximas citas').or(page.getByText('Todavía no tenés citas agendadas.')).first()
      ).toBeVisible();
    });

    test('ACEPTAR/RECHAZAR/ACTUALIZAR TURNO', async ({ page }) => {
      // (mutación) — solo verifica que los botones de estado existen; no se clickean.
      await openCitasPanel(page);
      const actions = page.getByRole('button', { name: /^(Confirmar|Completar)$/ });
      test.skip((await actions.count()) === 0, 'La cuenta no tiene citas PENDING/CONFIRMED');
      await expect(actions.first()).toBeVisible();
      await expect(page.getByRole('button', { name: 'Cancelar', exact: true }).first()).toBeVisible();
    });

    test('CREAR BLOQUEO HORARIO', async ({ page }) => {
      // (mutación) — abre el formulario de bloqueo; no se envía.
      const dialog = await openDayModal(page);
      await dialog.getByRole('button', { name: 'Bloquear horario' }).click();
      await expect(dialog.getByLabel('Desde')).toBeVisible();
      await expect(dialog.getByLabel('Motivo')).toBeVisible();
      await expect(dialog.getByLabel('Nota (opcional)')).toBeVisible();
    });

    test('BORRAR BLOQUEO', async ({ page }) => {
      // (mutación) — solo verifica el botón "Eliminar" de un bloqueo en el día actual; no se clickea.
      const dialog = await openDayModal(page);
      const del = dialog.getByRole('button', { name: 'Eliminar' });
      test.skip((await del.count()) === 0, 'No hay bloqueos en el día abierto (hoy)');
      await expect(del.first()).toBeVisible();
    });

    test('EDITAR DISPONIBILIDAD SEMANAL', async () => {
      // components/agenda/WeeklyAvailabilityDialog.tsx existe pero no está montado en ninguna página.
      test.skip(true, 'WeeklyAvailabilityDialog no se renderiza en /profesional/agenda — no alcanzable desde la UI');
    });

    test('CONECTAR GOOGLE CALENDAR', async ({ page }) => {
      // (mutación) — solo verifica el link OAuth; no se navega.
      await page.goto('/profesional/agenda');
      const connect = page.getByRole('link', { name: 'Conectar Google Calendar' });
      test.skip((await connect.count()) === 0, 'Google Calendar ya está conectado');
      await expect(connect).toHaveAttribute('href', '/api/profesional/google-calendar/connect');
    });

    test('SINCRONIZAR GOOGLE CALENDAR', async ({ page }) => {
      // (mutación) — solo verifica el botón; no se clickea.
      await page.goto('/profesional/agenda');
      const sync = page.getByRole('button', { name: 'Actualizar turnos' });
      test.skip((await sync.count()) === 0, 'Google Calendar no está conectado');
      await expect(sync).toBeEnabled();
    });

    test('DESCONECTAR GOOGLE CALENDAR', async ({ page }) => {
      // (mutación) — solo verifica el botón; no se clickea.
      await page.goto('/profesional/agenda');
      const disconnect = page.getByRole('button', { name: 'Desconectar Google Calendar' });
      test.skip((await disconnect.count()) === 0, 'Google Calendar no está conectado');
      await expect(disconnect).toBeEnabled();
    });
  });

  // ── 11. Mensajes y notificaciones ────────────────────────────────────────

  test.describe('Mensajes y notificaciones', () => {
    test('LISTA CONVERSACIONES PROFESIONAL', async ({ page }) => {
      await page.goto('/profesional/mensajes');
      await expect(page).toHaveURL(/\/profesional\/mensajes$/);
      await expect(page.getByRole('heading', { name: 'Mensajes', level: 1 })).toBeVisible();
      const items = page.locator('a[href^="/profesional/mensajes/"]');
      if ((await items.count()) === 0) {
        await expect(page.getByText('Todavía no tenés conversaciones')).toBeVisible();
      } else {
        await expect(items.first()).toBeVisible();
      }
    });

    test('CHAT PROFESIONAL', async ({ page }) => {
      // (mutación) — solo abre el hilo y verifica el input; no se envía nada.
      await page.goto('/profesional/mensajes');
      const first = page.locator('a[href^="/profesional/mensajes/"]').first();
      test.skip((await first.count()) === 0, 'La cuenta no tiene conversaciones');
      await first.click();
      await page.waitForURL(/\/profesional\/mensajes\/[^/]+$/);
      await expect(page.getByPlaceholder('Escribí un mensaje...')).toBeVisible();
      await expect(page.getByText('Cargando mensajes...')).toBeHidden({ timeout: 15_000 });
    });

    test('DROPDOWN BANDEJA MENSAJES', async ({ page }) => {
      await page.goto('/profesional/servicios');
      if (isMobile(page)) {
        // En mobile no hay dropdown: el menú hamburguesa tiene un link directo a mensajes.
        await openMobileMenuIfNeeded(page);
        await expect(page.locator('a[aria-label="Mensajes"]')).toHaveAttribute('href', '/profesional/mensajes');
        return;
      }
      await page.locator('button[aria-label="Mensajes"]:not([disabled])').first().click();
      await expect(page.getByText('Bandeja de entrada')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Ver todos los mensajes' })).toBeVisible();
    });

    test('MESSENGER DOCK', async ({ page }) => {
      // (mutación) — solo despliega la lista del dock; no se abre chat ni se envía.
      test.skip(isMobile(page), 'El dock de chat solo se muestra en desktop (hidden lg:flex)');
      await page.goto('/profesional/servicios');
      await settle(page);
      const dockToggle = page.locator('div.fixed.bottom-0 button', { hasText: 'Mensajes' });
      test.skip((await dockToggle.count()) === 0, 'El dock no se muestra: la cuenta no tiene conversaciones');
      await dockToggle.click();
      await expect(page.locator('div.fixed.bottom-0 button').nth(1)).toBeVisible();
    });

    test('NOTIFICACIONES', async ({ page }) => {
      // Solo abre la bandeja; no se clickea ninguna notificación (marcaría leída).
      await page.goto('/profesional/servicios');
      await openMobileMenuIfNeeded(page);
      await page.locator('button[aria-label="Notificaciones"]:visible').first().click();
      await expect(page.getByText('Notificaciones', { exact: true })).toBeVisible();
      await expect(
        page.getByText('Sin notificaciones').or(page.locator('div.divide-gray-50 > button').first())
      ).toBeVisible();
    });

    test('MARCAR NOTIFICACIONES LEÍDAS', async ({ page }) => {
      // (mutación) — solo verifica el botón "Marcar todas como leídas"; no se clickea.
      await page.goto('/profesional/servicios');
      await settle(page);
      await openMobileMenuIfNeeded(page);
      await page.locator('button[aria-label="Notificaciones"]:visible').first().click();
      const markAll = page.getByRole('button', { name: 'Marcar todas como leídas' });
      test.skip((await markAll.count()) === 0, 'No hay notificaciones sin leer');
      await expect(markAll).toBeVisible();
    });
  });
});
