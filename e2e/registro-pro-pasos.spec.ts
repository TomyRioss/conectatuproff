/**
 * E2E — Registro profesional multi-paso: "Siguiente" valida solo el paso 1 y no
 * dispara submit; el paso 2 arranca limpio; errores en español.
 * Endpoints mockeados con page.route: no lee ni escribe DB.
 */
import { test, expect, type Page } from '@playwright/test';

async function mockApis(page: Page) {
  const registerCalls: string[] = [];
  await page.route('**/api/register/check-username**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ available: true }) })
  );
  await page.route('**/api/subcategorias', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ name: 'Pilates' }]) })
  );
  await page.route('**/api/register/profesional', (route) => {
    registerCalls.push(route.request().method());
    return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: 'mock' }) });
  });
  return registerCalls;
}

async function fillStep1(page: Page) {
  await page.getByLabel('Nombre', { exact: true }).fill('Ana');
  await page.getByLabel('Apellido').fill('Lopez');
  await page.getByLabel('Nombre de usuario').fill('ana_lopez');
  await page.getByLabel('Email').fill('ana@example.com');
  await page.getByPlaceholder('Mínimo 8 caracteres').fill('password123');
  await page.getByPlaceholder('Repetí tu contraseña').fill('password123');
  await page.getByLabel('Profesión').fill('Pilates');
  await page.keyboard.press('Escape');
}

const BANNER = 'Revisá los datos marcados';

test.describe('Registro profesional — pasos', () => {
  test('Siguiente en paso 1 abre paso 2 limpio (sin errores ni banner ni submit)', async ({ page }, testInfo) => {
    const calls = await mockApis(page);
    await page.goto('/profesional/register');
    await fillStep1(page);

    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByText('Paso 2 de 2')).toBeVisible();
    await page.waitForTimeout(1200);

    await expect(page.getByText(BANNER)).toHaveCount(0);
    await expect(page.getByText('Requerido')).toHaveCount(0);
    await expect(page.getByText(/Invalid input|Elegí una provincia|Elegí un municipio/)).toHaveCount(0);
    expect(calls).toHaveLength(0);
    await page.screenshot({ path: `scripts/qa/registro-pro-paso2-limpio-${testInfo.project.name}.png` });
  });

  test('Enter en un input del paso 1 no envía ni avanza con datos inválidos', async ({ page }) => {
    const calls = await mockApis(page);
    await page.goto('/profesional/register');
    await page.getByLabel('Nombre', { exact: true }).fill('Ana');
    await page.getByLabel('Nombre', { exact: true }).press('Enter');
    await page.getByLabel('Email').fill('ana@example.com');
    await page.getByLabel('Email').press('Enter');
    await page.waitForTimeout(800);

    await expect(page.getByText('Paso 1 de 2')).toBeVisible();
    await expect(page.getByText(BANNER)).toHaveCount(0);
    expect(calls).toHaveLength(0);
  });

  test('Enter en paso 1 completo avanza a paso 2 sin errores', async ({ page }) => {
    const calls = await mockApis(page);
    await page.goto('/profesional/register');
    await fillStep1(page);
    await page.getByPlaceholder('Repetí tu contraseña').press('Enter');
    await expect(page.getByText('Paso 2 de 2')).toBeVisible();
    await page.waitForTimeout(800);
    await expect(page.getByText(BANNER)).toHaveCount(0);
    await expect(page.getByText('Requerido')).toHaveCount(0);
    expect(calls).toHaveLength(0);
  });

  test('Crear cuenta vacío -> mensajes en español', async ({ page }, testInfo) => {
    const calls = await mockApis(page);
    await page.goto('/profesional/register');
    await fillStep1(page);
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await expect(page.getByText('Paso 2 de 2')).toBeVisible();

    await page.getByRole('button', { name: 'Crear cuenta profesional' }).click();
    await expect(page.getByText('Requerido')).toBeVisible();
    await expect(page.getByText('Elegí una provincia')).toBeVisible();
    await expect(page.getByText('Elegí un municipio')).toBeVisible();
    await expect(page.getByText(/Invalid input/)).toHaveCount(0);
    await expect(page.getByText(BANNER).first()).toBeVisible();
    expect(calls).toHaveLength(0);
    await page.screenshot({ path: `scripts/qa/registro-pro-paso2-errores-${testInfo.project.name}.png` });
  });
});
