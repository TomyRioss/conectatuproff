/**
 * E2E — FEATURE-MAP sección 4: VALIDAR USERNAME EN REGISTRO PROFESIONAL.
 * Endpoint mockeado con page.route: no lee ni escribe DB.
 */
import { test, expect, type Page } from '@playwright/test';

async function mockCheck(page: Page, body: unknown, status = 200) {
  const calls: string[] = [];
  await page.route('**/api/register/check-username**', async (route) => {
    calls.push(new URL(route.request().url()).searchParams.get('username') ?? '');
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });
  return calls;
}

test.describe('Registro profesional — username', () => {
  test('"Tomas Rios" -> tomas_rios disponible (verde + check), input intacto', async ({ page }, testInfo) => {
    const calls = await mockCheck(page, { available: true });
    await page.goto('/profesional/register');
    const input = page.getByLabel('Nombre de usuario');
    await input.fill('Tomas Rios');

    await expect(input).toHaveValue('Tomas Rios');
    const feedback = page.getByRole('status').filter({ has: page.getByTestId('username-normalized') });
    await expect(feedback).toHaveAttribute('data-status', 'available');
    await expect(page.getByTestId('username-normalized')).toHaveText('tomas_rios');
    await expect(feedback).toContainText('disponible');
    await expect(feedback.locator('p')).toHaveClass(/text-green-700/);
    expect(calls).toEqual(['tomas_rios']);
    await page.screenshot({ path: `scripts/qa/username-disponible-${testInfo.project.name}.png` });
  });

  test('username tomado -> rojo con X', async ({ page }, testInfo) => {
    await mockCheck(page, { available: false });
    await page.goto('/profesional/register');
    const input = page.getByLabel('Nombre de usuario');
    await input.fill('Tomás Ríos');

    await expect(input).toHaveValue('Tomás Ríos');
    const feedback = page.getByRole('status').filter({ has: page.getByTestId('username-normalized') });
    await expect(feedback).toHaveAttribute('data-status', 'taken');
    await expect(page.getByTestId('username-normalized')).toHaveText('tomas_rios');
    await expect(feedback).toContainText('ya está en uso');
    await expect(feedback.locator('p')).toHaveClass(/text-red-600/);
    await page.screenshot({ path: `scripts/qa/username-tomado-${testInfo.project.name}.png` });
  });

  test('muy corto / inválido -> rojo sin consultar el endpoint', async ({ page }) => {
    const calls = await mockCheck(page, { available: true });
    await page.goto('/profesional/register');
    await page.getByLabel('Nombre de usuario').fill('!! a');
    const feedback = page.getByRole('status').filter({ has: page.getByTestId('username-normalized') });
    await expect(feedback).toHaveAttribute('data-status', 'short');
    await expect(feedback).toContainText('mínimo 3');
    await page.waitForTimeout(700);
    expect(calls).toHaveLength(0);
  });

  test('error del endpoint -> feedback inline', async ({ page }) => {
    await mockCheck(page, { error: 'SERVER_ERROR' }, 500);
    await page.goto('/profesional/register');
    await page.getByLabel('Nombre de usuario').fill('Tomas Rios');
    const feedback = page.getByRole('status').filter({ has: page.getByTestId('username-normalized') });
    await expect(feedback).toHaveAttribute('data-status', 'error');
    await expect(feedback).toContainText('No pudimos verificar');
  });
});
