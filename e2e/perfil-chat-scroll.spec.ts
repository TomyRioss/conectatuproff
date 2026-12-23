import { test, expect, type Page } from '@playwright/test'

// Perfil público con conversación previa: la página no se desplaza sola; solo se mueve el chat.
// Sesión y mensajes simulados. Ningún método distinto de GET llega al servidor.

const CONVERSATION_ID = 'e2e-conversacion'
const MESSAGES = Array.from({ length: 30 }, (_, i) => ({
  id: `e2e-msg-${i + 1}`,
  body: `Mensaje de prueba ${i + 1}`,
  senderRole: i % 2 === 0 ? 'CLIENT' : 'PROFESSIONAL',
  createdAt: new Date(Date.UTC(2026, 0, 1, 12, i)).toISOString(),
}))

const chatScroller = (page: Page) => page.locator('#mensajes .overflow-y-auto')
const pageScrollY = (page: Page) => page.evaluate(() => window.scrollY)

/** Abre un perfil público real como cliente simulado y espera los 30 mensajes. */
async function openProfileWithConversation(page: Page) {
  const getOk = async (url: string) => {
    let html = ''
    await expect(async () => {
      const res = await page.request.get(url, { timeout: 60_000 })
      expect(res.status(), url).toBe(200)
      html = await res.text()
    }).toPass({ timeout: 60_000 })
    return html
  }
  const list = await getOk('/explore/profesionales')
  const slug = list.match(/href="\/perfil\/profesional\/([^"/]+)"/)?.[1]
  expect(slug, 'profesional en el listado').toBeTruthy()
  const profile = `/perfil/profesional/${slug}`
  // El id viaja en el payload RSC, con comillas escapadas.
  const professionalId = (await getOk(profile)).match(/professionalId\\?":\\?"([^"\\]+)/)?.[1]
  expect(professionalId, 'professionalId en el perfil').toBeTruthy()

  let sessionRequested = false
  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const { pathname } = new URL(request.url())
    if (request.method() !== 'GET') {
      return route.fulfill({ json: { ok: true, conversationId: CONVERSATION_ID } })
    }
    if (pathname === '/api/auth/session') {
      sessionRequested = true
      return route.fulfill({
        json: {
          user: { id: 'e2e-cliente', name: 'Cliente E2E', email: 'cliente@e2e.test', role: 'CLIENT' },
          expires: '2099-01-01T00:00:00.000Z',
        },
      })
    }
    if (pathname === '/api/mensajes') {
      return route.fulfill({
        json: {
          conversations: [
            {
              id: CONVERSATION_ID,
              professionalId,
              otherName: 'Profesional E2E',
              otherAvatar: null,
              lastMessage: MESSAGES.at(-1)!.body,
              lastMessageAt: MESSAGES.at(-1)!.createdAt,
            },
          ],
        },
      })
    }
    if (pathname === `/api/mensajes/${CONVERSATION_ID}`) {
      return route.fulfill({ json: { messages: MESSAGES } })
    }
    return route.continue()
  })

  await page.goto(profile)
  // El servidor entrega sesión nula y SessionProvider no la vuelve a pedir:
  // el aviso de "otra pestaña" lo obliga a leer la sesión simulada.
  await expect(async () => {
    if (!sessionRequested) {
      await page.evaluate(() => {
        const channel = new BroadcastChannel('next-auth')
        channel.postMessage({ event: 'session', data: { trigger: 'getSession' } })
        channel.close()
      })
    }
    await expect(chatScroller(page).getByText(MESSAGES.at(-1)!.body, { exact: true })).toBeAttached({ timeout: 2_000 })
  }).toPass({ timeout: 60_000 })
}

/** El mensaje queda dentro del área visible del contenedor del chat. */
async function expectVisibleInChat(page: Page, body: string) {
  await expect(async () => {
    const box = (await chatScroller(page).boundingBox())!
    const message = (await chatScroller(page).getByText(body, { exact: true }).boundingBox())!
    expect(message.y).toBeGreaterThanOrEqual(box.y - 1)
    expect(message.y + message.height).toBeLessThanOrEqual(box.y + box.height + 1)
  }).toPass({ timeout: 10_000 })
}

test.describe('Perfil público — scroll del chat', () => {
  test.describe.configure({ timeout: 120_000 })

  test('al cargar con conversación previa la página no se desplaza', async ({ page }) => {
    await openProfileWithConversation(page)
    // Espera fija: un scroll suave indebido tarda en terminar.
    await page.waitForTimeout(1_500)
    expect(await pageScrollY(page)).toBe(0)
    await expect(page.getByRole('heading', { level: 2, name: 'Servicios', exact: true })).toBeAttached()
  })

  test('el contenedor de mensajes queda al final de su scroll', async ({ page }) => {
    await openProfileWithConversation(page)
    const scroller = chatScroller(page)
    expect(await scroller.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(0)
    await expect
      .poll(() => scroller.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop))
      .toBeLessThanOrEqual(2)
    await expectVisibleInChat(page, MESSAGES.at(-1)!.body)
  })

  test('al enviar, el último mensaje queda visible y la página no salta', async ({ page }) => {
    await openProfileWithConversation(page)
    await page.waitForTimeout(1_500)
    const input = page.getByRole('textbox', { name: 'Tu consulta' })
    await input.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    const before = await pageScrollY(page)

    const body = 'Mensaje nuevo enviado desde e2e'
    await input.fill(body)
    const sent = page.waitForRequest(
      (r) => r.method() === 'POST' && new URL(r.url()).pathname === `/api/mensajes/${CONVERSATION_ID}`,
    )
    await input.press('Enter')
    await sent
    await page.waitForTimeout(1_500)

    await expectVisibleInChat(page, body)
    expect(Math.abs((await pageScrollY(page)) - before)).toBeLessThanOrEqual(2)
  })
})
