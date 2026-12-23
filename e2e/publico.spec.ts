import { test, expect, type Page } from '@playwright/test'

// Secciones 1, 2 y 3 de docs/FEATURE-MAP.md (Público).
// Regla: nada de escrituras en DB. Las filas (mutación) solo verifican que la UI es accesible.

const MUTATION_SKIP = 'mutación — sin permiso de escritura en DB'

function isDesktop(page: Page) {
  return (page.viewportSize()?.width ?? 0) >= 1024
}

/** Descubre usernames de profesionales navegando el listado público. */
async function discoverProSlugs(page: Page, max = 8): Promise<string[]> {
  await page.goto('/explore/profesionales')
  const hrefs = await page
    .locator('a[href^="/perfil/profesional/"]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''))
  const slugs = hrefs
    .map((h) => h.split('/')[3])
    .filter((s): s is string => !!s)
  return [...new Set(slugs)].slice(0, max)
}

/** Descubre un link de detalle de servicio "/[handle]/servicios/[id]" desde /buscar. */
async function discoverServiceHref(page: Page): Promise<string | null> {
  await page.goto('/buscar')
  const link = page.locator('a[href*="/servicios/"]').first()
  if ((await link.count()) === 0) return null
  return link.getAttribute('href')
}

// ───────────────────────── 1. Home y navegación ─────────────────────────

test.describe('1. Público — Home y navegación', () => {
  test('VER HOME', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: /profesional ideal/i })).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Rubro de servicios' }).first()).toBeVisible()
    await expect(page.locator('footer')).toBeVisible()
  })

  test('VER CATEGORÍAS HOME', async ({ page }) => {
    await page.goto('/')
    const heading = page.getByRole('heading', { name: 'Explorá por rubro' })
    // La sección retorna null si no hay rubros con servicios activos.
    test.skip((await heading.count()) === 0, 'Sin categorías con servicios activos en DB')
    await expect(heading).toBeVisible()
    // Link "Ver todas" es sm:hidden: solo existe en mobile.
    if (!isDesktop(page)) {
      await expect(page.getByRole('link', { name: 'Ver todas las categorías →' })).toHaveAttribute('href', '/buscar')
    }
  })

  test('VER PROFESIONALES DESTACADOS', async ({ page }) => {
    await page.goto('/')
    const heading = page.getByRole('heading', { name: 'Profesionales Verificados', exact: true })
    test.skip((await heading.count()) === 0, 'Sin profesionales destacados en DB')
    await expect(heading).toBeVisible()
    await expect(page.locator('#servicios a[href^="/perfil/profesional/"]').first()).toBeVisible()
  })

  test('VER CIUDADES', async () => {
    // components/home/CitiesSection.tsx existe pero app/page.tsx no la renderiza.
    test.skip(true, 'CitiesSection no está montada en la home (app/page.tsx)')
  })

  test('VER CÓMO FUNCIONA', async ({ page }) => {
    await page.goto('/')
    const section = page.locator('#como-funciona')
    await expect(section.getByRole('heading', { name: '¿Cómo funciona?' })).toBeVisible()
    for (const step of ['Elegí al profesional', 'Coordiná el servicio', 'Servicio completado']) {
      await expect(section.getByRole('heading', { name: step })).toBeVisible()
    }
  })

  test('CTA BANNER PROFESIONAL', async ({ page }) => {
    await page.goto('/')
    const banner = page.locator('#para-profesionales')
    await expect(banner.getByRole('heading', { name: /Llená los huecos de tu agenda/ })).toBeVisible()
    const cta = banner.getByRole('link', { name: /Crear perfil gratis/ })
    await expect(cta).toHaveAttribute('href', '/profesional/login')
    await cta.click()
    await expect(page).toHaveURL(/\/profesional\/login/)
  })

  test('BUSCAR DESDE NAVBAR', async ({ page }) => {
    await page.goto('/')
    // Anónimo: el buscador del navbar solo existe en desktop (lg). En mobile solo aparece logueado.
    test.skip(!isDesktop(page), 'Buscador del navbar solo visible en desktop para anónimos')
    const nav = page.locator('nav').first()
    const cats = (await (await page.request.get('/api/categorias')).json()) as Array<{ name: string; slug: string }>
    test.skip(cats.length === 0, 'Sin categorías')
    await nav.getByRole('combobox', { name: 'Rubro de servicios' }).first().click()
    await page.getByRole('option', { name: cats[0].name, exact: true }).first().click()
    await nav.getByRole('button', { name: 'Buscar', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/buscar\\?.*categoria=${encodeURIComponent(cats[0].slug)}`))
    await expect(page.getByTestId('buscar-titulo')).toContainText(`Servicios de ${cats[0].name}`)
  })

  test('BUSCAR CON IA', async ({ page }) => {
    await page.goto('/')
    test.skip(!isDesktop(page), 'Botón "Buscar con IA" del navbar solo visible en desktop')
    // Navbar tiene 2 botones "Buscar con IA" (ícono + texto); ambos abren el diálogo.
    await page.getByRole('button', { name: 'Buscar con IA' }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name: 'Buscar con IA' })).toBeVisible()
    await expect(dialog.getByPlaceholder(/Necesito un masajista en Palermo/)).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Completar búsqueda' })).toBeVisible()
    // No se envía: consume la API de IA.
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  test('MENÚ CATEGORÍAS NAVBAR', async ({ page }) => {
    await page.goto('/')
    // Anónimo en desktop: dropdown "Explorar" con categorías. "Buscar Servicios" solo existe para rol PROFESSIONAL.
    test.skip(!isDesktop(page), 'Menú de categorías del navbar solo visible en desktop para anónimos')
    await page.locator('nav').first().getByRole('button', { name: 'Explorar' }).click()
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    const firstItem = menu.getByRole('menuitem').first()
    await expect(firstItem).toBeVisible()
    await expect(firstItem).toHaveAttribute('href', /\/buscar\?categoria=/)
  })

  test('CHATBOT FLOTANTE (mutación)', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Abrir asistente' }).click()
    await expect(page.getByText('Mora', { exact: true }).first()).toBeVisible()
    const input = page.getByPlaceholder('Escribí tu consulta...')
    await expect(input).toBeVisible()
    // Validación cliente: "Enviar" deshabilitado con input vacío. No se envía nada.
    await expect(page.getByRole('button', { name: 'Enviar', exact: true })).toBeDisabled()
    await input.fill('Hola')
    await expect(page.getByRole('button', { name: 'Enviar', exact: true })).toBeEnabled()
  })

  test('FOOTER LINKS', async ({ page }) => {
    await page.goto('/')
    // Footer rediseñado: links siempre visibles (sin acordeones) en mobile y desktop.
    const footer = page.getByRole('contentinfo')
    await expect(footer).toBeVisible()
    const link = footer.getByRole('link', { name: 'Explorar categorías' })
    await link.scrollIntoViewIfNeeded()
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('href', '/explore')
    const buscar = footer.getByRole('link', { name: 'Buscar profesionales' })
    await expect(buscar).toBeVisible()
    await expect(buscar).toHaveAttribute('href', '/buscar')
    await link.click()
    await expect(page).toHaveURL(/\/explore$/)
  })
})

// ───────────────────────── 2. Búsqueda y exploración ─────────────────────────

test.describe('2. Público — Búsqueda y exploración', () => {
  test('BUSCAR PROFESIONALES', async ({ page }) => {
    await page.goto('/buscar')
    await expect(page.getByRole('heading', { level: 1, name: 'Resultados de búsqueda' })).toBeVisible()
    await expect(page.getByRole('main').getByRole('combobox', { name: 'Rubro de servicios' })).toBeVisible()
    await expect(page.getByRole('main').getByRole('button', { name: 'Ubicación' })).toBeVisible()
    // Precio y orden: inline en desktop, dentro del sheet "Filtros" en mobile (ver search-filters.spec.ts).
    await expect(isDesktop(page) ? page.getByPlaceholder('Precio mín.') : page.getByRole('button', { name: /^Filtros/ })).toBeVisible()
  })

  test('FILTRAR BÚSQUEDA', async ({ page }) => {
    await page.goto('/buscar')
    // Ordenar: no depende de datos. En mobile vive dentro del sheet "Filtros".
    if (!isDesktop(page)) await page.getByRole('button', { name: /^Filtros/ }).click()
    await page.locator('select[aria-label="Ordenar por"]:visible').selectOption('precio_asc')
    if (!isDesktop(page)) await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page).toHaveURL(/sort=precio_asc/)

    // Categoría: depende de /api/categorias.
    const catSelect = page.locator('select').filter({ has: page.locator('option', { hasText: 'Categoría' }) })
    await expect.poll(() => catSelect.locator('option').count(), { timeout: 10_000 }).toBeGreaterThan(1).catch(() => {})
    const options = await catSelect.locator('option').evaluateAll((els) =>
      els.map((e) => (e as HTMLOptionElement).value).filter(Boolean),
    )
    test.skip(options.length === 0, 'Sin categorías en DB')
    await catSelect.selectOption(options[0])
    await expect(page).toHaveURL(new RegExp(`categoria=${options[0]}`))
    await expect(page).toHaveURL(/sort=precio_asc/)
  })

  test('BÚSQUEDA POR QUERY', async ({ page }) => {
    await page.goto('/search/masajes')
    await expect(page).toHaveURL(/\/buscar\?.*servicio=masajes/)
    await expect(page.getByTestId('buscar-titulo')).toBeVisible()
  })

  test('EXPLORAR', async ({ page }) => {
    await page.goto('/explore')
    await expect(page.getByRole('heading', { level: 1, name: 'Explorar' })).toBeVisible()
  })

  test('EXPLORAR PROFESIONALES', async ({ page }) => {
    await page.goto('/explore/profesionales')
    await expect(page.getByRole('heading', { level: 1, name: 'Profesionales' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Todos los profesionales' })).toBeVisible()
  })

  test('PROFESIONALES CERCANOS', async ({ page }) => {
    // Ciudad cacheada en localStorage => evita geolocalización real y reverse-geocode externo.
    // "a" matchea por "contains" casi cualquier location cargada.
    await page.addInitScript(() => {
      try { localStorage.setItem('explore_city', 'a') } catch {}
    })
    const nearbyResp = page.waitForResponse((r) => r.url().includes('/api/explore/nearby'))
    await page.goto('/explore')
    const resp = await nearbyResp
    expect(resp.ok()).toBeTruthy()
    const data = (await resp.json()) as unknown[]
    test.skip(data.length === 0, 'Sin profesionales con ubicación en DB')
    await expect(page.getByRole('heading', { name: 'Profesionales cerca de tí' })).toBeVisible()
  })
})

// ───────────────────────── 3. Perfiles y servicios ─────────────────────────

test.describe('3. Público — Perfiles y servicios', () => {
  test.describe.configure({ timeout: 90_000 })

  test('VER PERFIL PROFESIONAL', async ({ page }) => {
    const slugs = await discoverProSlugs(page, 1)
    test.skip(slugs.length === 0, 'Sin profesionales en /explore/profesionales')
    await page.goto(`/perfil/profesional/${slugs[0]}`)
    await expect(page.getByRole('heading', { name: 'Opiniones de clientes' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Agendá tu cita/ })).toHaveAttribute(
      'href',
      `/perfil/profesional/${slugs[0]}/agendar`,
    )
  })

  for (const kind of [
    { title: 'VER CERTIFICACIONES PROFESIONAL', path: 'certifications', h1: /^Certificaciones de / },
    { title: 'VER EDUCACIÓN PROFESIONAL', path: 'education', h1: /^Educación de / },
  ]) {
    test(kind.title, async ({ page }) => {
      const slugs = await discoverProSlugs(page)
      let found: string | null = null
      for (const slug of slugs) {
        await page.goto(`/perfil/profesional/${slug}`)
        if ((await page.locator(`a[href="/perfil/profesional/${slug}/${kind.path}"]`).count()) > 0) {
          found = slug
          break
        }
      }
      test.skip(!found, `Ningún profesional con ${kind.path} cargadas`)
      await page.locator(`a[href="/perfil/profesional/${found}/${kind.path}"]`).first().click()
      await expect(page).toHaveURL(new RegExp(`/perfil/profesional/${found}/${kind.path}$`))
      await expect(page.getByRole('heading', { level: 1, name: kind.h1 })).toBeVisible()
    })
  }

  test('VER PORTFOLIO PROFESIONAL', async ({ page }) => {
    const slugs = await discoverProSlugs(page)
    let found = false
    for (const slug of slugs) {
      await page.goto(`/perfil/profesional/${slug}`)
      if ((await page.locator('#portfolio-heading').count()) > 0) {
        found = true
        break
      }
    }
    test.skip(!found, 'Ningún profesional con portfolio cargado')
    await expect(page.getByText('Trabajos realizados')).toBeVisible()
    const open = page.getByRole('button', { name: /^Ver detalles: / }).first()
    // El botón lleva el título de la publicación; sin título dice "Publicación".
    const label = (await open.getAttribute('aria-label'))!.replace('Ver detalles: ', '')
    const card = page.locator('article').filter({ has: open })
    const description = await card.locator('p.line-clamp-2').allTextContents()
    await open.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAccessibleDescription('Detalles de un trabajo ya realizado')
    await expect(dialog.getByRole('heading', { name: label === 'Publicación' ? 'Trabajo realizado' : label })).toBeAttached()
    if (description[0]) await expect(dialog).toContainText(description[0])
  })

  test('VER RESEÑAS', async ({ page }) => {
    const slugs = await discoverProSlugs(page, 1)
    test.skip(slugs.length === 0, 'Sin profesionales en /explore/profesionales')
    await page.goto(`/perfil/profesional/${slugs[0]}`)
    await expect(page.getByRole('heading', { name: 'Reseñas', exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Opiniones de clientes' })).toBeVisible()
  })

  test('VER VIDEO INTRO', async ({ page }) => {
    const slugs = await discoverProSlugs(page)
    let found = false
    for (const slug of slugs) {
      await page.goto(`/perfil/profesional/${slug}`)
      if ((await page.getByRole('button', { name: 'Reproducir video de introducción' }).count()) > 0) {
        found = true
        break
      }
    }
    test.skip(!found, 'Ningún profesional con video de introducción')
    await page.getByRole('button', { name: 'Reproducir video de introducción' }).click()
    await expect(page.getByRole('dialog').locator('video')).toBeVisible()
  })

  test('VER PERFIL CLIENTE (auth)', async ({ page }) => {
    // Sin credenciales de cliente en CREDENTIALS.md: se verifica el guard de auth.
    await page.goto('/perfil/cliente/usuario-inexistente-e2e')
    await expect(page).toHaveURL(/\/login/)
  })

  test('VER SERVICIO POR HANDLE', async ({ page }) => {
    const href = await discoverServiceHref(page)
    test.skip(!href, 'Sin servicios activos en /buscar')
    await page.goto(href!)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Galería' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Servicios de este profesional' })).toBeVisible()
  })

  test('CTA RESERVAR SERVICIO', async ({ page }) => {
    const href = await discoverServiceHref(page)
    test.skip(!href, 'Sin servicios activos en /buscar')
    await page.goto(href!)
    const [, handle, , serviceId] = href!.split('/')
    const cta = page.getByRole('link', { name: 'Agendar', exact: true }).first()
    await expect(cta).toBeVisible()
    await expect(cta).toHaveAttribute('href', `/perfil/profesional/${handle}/agendar?service=${serviceId}`)
  })

  test('CONTACTAR PROFESIONAL (auth) (mutación)', async ({ page }) => {
    const slugs = await discoverProSlugs(page, 1)
    test.skip(slugs.length === 0, 'Sin profesionales en /explore/profesionales')
    await page.goto(`/perfil/profesional/${slugs[0]}`)
    // Solo UI: input visible y botón deshabilitado vacío. No se envía.
    const input = page.getByPlaceholder('Escribí tu consulta...')
    await expect(input).toBeVisible()
    const send = page.getByRole('button', { name: 'Enviar mensaje' })
    await expect(send).toBeDisabled()
    await input.fill('Hola')
    await expect(send).toBeEnabled()
  })

  test('AGREGAR FAVORITO (auth) (mutación)', async ({ page }) => {
    const slugs = await discoverProSlugs(page, 1)
    test.skip(slugs.length === 0, 'Sin profesionales en /explore/profesionales')
    await page.goto(`/perfil/profesional/${slugs[0]}`)
    // Solo visibilidad: no se hace click (dispara POST /api/favoritos).
    await expect(page.getByRole('button', { name: 'Agregar a favoritos' }).first()).toBeVisible()
  })

  test('QUITAR FAVORITO (auth) (mutación)', async () => {
    test.skip(true, MUTATION_SKIP)
  })
})
