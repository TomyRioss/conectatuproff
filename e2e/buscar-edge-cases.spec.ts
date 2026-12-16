import { test, expect, type Page } from '@playwright/test'

// Búsqueda: edge cases. Solo lectura. Depende del dato real "Eliana Cocimano - Profesora de Baile" (sin servicios).
// Mobile 375 y desktop 1280 (proyectos de playwright.config.ts).

const urlExpect = expect.configure({ timeout: 45_000 })
const ELIANA = (page: Page) => page.getByRole('heading', { name: 'Eliana Cocimano' })
const VACIO = (page: Page) => page.getByTestId('buscar-vacio')

function isDesktop(page: Page) {
  return (page.viewportSize()?.width ?? 0) >= 1024
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
}

/** Registra errores de página (excepciones JS no capturadas) y console.error propios. */
function trackErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() !== 'error') return
    const t = m.text()
    // Recursos externos/imagenes que fallan por red no son errores de la búsqueda.
    if (/Failed to load resource|favicon|net::ERR|ERR_BLOCKED/i.test(t)) return
    errors.push(`console: ${t}`)
  })
  return errors
}

async function expectFound(page: Page, url: string) {
  await page.goto(url)
  await urlExpect(ELIANA(page)).toBeVisible()
  await expect(page.getByText('No encontramos profesionales')).toHaveCount(0)
}

test.describe('Búsqueda: casos de término', () => {
  test.describe.configure({ timeout: 90_000 })

  const found = [
    'baile',
    'Baile',
    'BAILE',
    'báile',
    'BÁILE',
    'bailar',
    'bailarina',
    'baile%20',
    '%20%20baile%20%20',
    'profesora',
    'Profesora de Baile',
    'profesora%20de%20baile',
    'bailar%20xyzxyz', // OR entre términos: uno coincide
  ]
  for (const term of found) {
    test(`"${decodeURIComponent(term)}" encuentra a Eliana`, async ({ page }) => {
      const errors = trackErrors(page)
      await expectFound(page, `/buscar?servicio=${term}`)
      expect(errors).toEqual([])
    })
  }

  test('el término con espacios extra se recorta en el título', async ({ page }) => {
    await page.goto('/buscar?servicio=%20%20baile%20%20')
    await urlExpect(page.getByTestId('buscar-titulo')).toHaveText('Servicios de baile')
  })

  test('solo espacios se trata como búsqueda vacía (lista general, sin error)', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/buscar?servicio=%20%20%20')
    await urlExpect(page.getByTestId('buscar-titulo')).toHaveText('Resultados de búsqueda')
    await expect(page.getByText('Application error')).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('servicio vacío (?servicio=) y sin parámetros no rompen', async ({ page }) => {
    for (const url of ['/buscar?servicio=', '/buscar', '/buscar?']) {
      const res = await page.goto(url)
      expect(res?.status()).toBe(200)
      await urlExpect(page.getByTestId('buscar-titulo')).toHaveText('Resultados de búsqueda')
    }
  })

  const nothing = [
    'zzzxqwy',
    '%25', // "%"
    '_',
    '.*',
    '%27%20OR%201%3D1',
    "'; DROP TABLE users; --",
    '<script>alert(1)</script>',
    '%F0%9F%92%83%F0%9F%8F%BD', // emojis
    '%E2%80%AE%00', // RTL override + NUL codificado
    '%5C',
    '(%3F%3D)',
    '%5B',
  ]
  for (const term of nothing) {
    test(`"${decodeURIComponent(term).slice(0, 25)}" no rompe y muestra estado vacío`, async ({ page }) => {
      const errors = trackErrors(page)
      let alerted = false
      page.on('dialog', async (d) => {
        alerted = true
        await d.dismiss()
      })
      const res = await page.goto(`/buscar?servicio=${term}`)
      expect(res?.status()).toBe(200)
      await urlExpect(VACIO(page)).toBeVisible()
      await expect(VACIO(page)).toContainText('No encontramos profesionales para tu búsqueda')
      await expect(VACIO(page)).not.toContainText('otra zona')
      await expect(ELIANA(page)).toHaveCount(0)
      expect(alerted).toBe(false)
      await expectNoHorizontalOverflow(page)
      expect(errors).toEqual([])
    })
  }

  test('término muy largo (3000 caracteres) no rompe ni desborda', async ({ page }) => {
    const errors = trackErrors(page)
    const res = await page.goto(`/buscar?servicio=${'a'.repeat(3000)}`)
    expect(res?.status()).toBe(200)
    await urlExpect(VACIO(page)).toBeVisible()
    await expectNoHorizontalOverflow(page)
    expect(errors).toEqual([])
  })

  test('muchas palabras (más de 6 términos) no rompe', async ({ page }) => {
    const res = await page.goto(`/buscar?servicio=${Array.from({ length: 40 }, (_, i) => `palabra${i}`).join('%20')}`)
    expect(res?.status()).toBe(200)
    await urlExpect(VACIO(page)).toBeVisible()
  })

  test('el título refleja el término escrito (escapado, sin HTML)', async ({ page }) => {
    await page.goto('/buscar?servicio=%3Cb%3Ebaile%3C%2Fb%3E')
    await urlExpect(page.getByTestId('buscar-titulo')).toHaveText('Servicios de <b>baile</b>')
    await expect(page.getByTestId('buscar-titulo').locator('b')).toHaveCount(0)
  })

  test('URL encoding: "baile%20y%20danza", "+" y UTF-8 de acento', async ({ page }) => {
    await expectFound(page, '/buscar?servicio=baile%20y%20danza')
    await expectFound(page, '/buscar?servicio=baile+y+danza')
    await expectFound(page, '/buscar?servicio=b%C3%A1ile')
  })

  test('parámetro servicio repetido toma el primer valor sin romper', async ({ page }) => {
    const res = await page.goto('/buscar?servicio=baile&servicio=zzzxqwy')
    expect(res?.status()).toBe(200)
    await urlExpect(ELIANA(page)).toBeVisible()
  })
})

test.describe('Búsqueda: filtros combinados', () => {
  test.describe.configure({ timeout: 90_000 })

  test('barrio inexistente: copy menciona la zona', async ({ page }) => {
    await page.goto('/buscar?servicio=baile&barrio=ZonaInexistenteXYZ')
    await urlExpect(VACIO(page)).toContainText('No encontramos profesionales en ZonaInexistenteXYZ')
    await expect(VACIO(page)).toContainText('otra zona')
  })

  test('barrio existente (Buenos Aires) + baile encuentra a Eliana; barrio es insensible a mayúsculas', async ({ page }) => {
    await expectFound(page, '/buscar?servicio=baile&barrio=Buenos%20Aires')
    await expectFound(page, '/buscar?servicio=baile&barrio=BUENOS%20AIRES')
  })

  test('barrio solo, sin servicio: título "Servicios en X"', async ({ page }) => {
    await page.goto('/buscar?barrio=CABA')
    await urlExpect(page.getByTestId('buscar-titulo')).toHaveText('Servicios en CABA')
  })

  test('servicio + barrio: título combinado', async ({ page }) => {
    await page.goto('/buscar?servicio=baile&barrio=CABA')
    await urlExpect(page.getByTestId('buscar-titulo')).toHaveText('Servicios de baile en CABA')
  })

  test('categoría inexistente: estado vacío con copy de filtros (no "otra zona")', async ({ page }) => {
    await page.goto('/buscar?servicio=baile&categoria=slug-que-no-existe-xyz')
    await urlExpect(VACIO(page)).toContainText('con esos filtros')
    await expect(VACIO(page)).not.toContainText('otra zona')
  })

  test('categoría real + término inexistente: vacío', async ({ page, request }) => {
    const cats = (await (await request.get('/api/categorias')).json()) as Array<{ slug: string }>
    expect(cats.length).toBeGreaterThan(0)
    await page.goto(`/buscar?servicio=zzzxqwy&categoria=${cats[0].slug}`)
    await urlExpect(VACIO(page)).toBeVisible()
    await expect(VACIO(page)).not.toContainText('otra zona')
  })

  test('slug de categoría con mayúsculas/ruido no genera 500', async ({ page }) => {
    for (const c of ['BAILE', '%25', '%27%20OR%201%3D1', '..%2F..%2Fetc']) {
      const res = await page.goto(`/buscar?categoria=${c}`)
      expect(res?.status()).toBe(200)
      await urlExpect(page.getByTestId('buscar-titulo')).toBeVisible()
    }
  })

  test('filtro de precio: alto excluye profesionales sin servicio (vacío con copy de filtros)', async ({ page }) => {
    await page.goto('/buscar?servicio=baile&precioMin=99999999')
    await urlExpect(VACIO(page)).toContainText('con esos filtros')
  })

  test('filtro de precio inválido (abc, -5, NaN) no rompe', async ({ page }) => {
    for (const q of ['precioMin=abc', 'precioMax=-5', 'precioMin=NaN&precioMax=Infinity', 'precioMin=1e999']) {
      const res = await page.goto(`/buscar?servicio=baile&${q}`)
      expect(res?.status()).toBe(200)
      await urlExpect(page.getByTestId('buscar-titulo')).toBeVisible()
    }
  })

  test('sort desconocido cae en relevancia sin error', async ({ page }) => {
    const res = await page.goto('/buscar?servicio=baile&sort=cualquiera')
    expect(res?.status()).toBe(200)
    await urlExpect(ELIANA(page)).toBeVisible()
  })

  test('cambiar un filtro desde la UI conserva el término', async ({ page }) => {
    test.skip(!isDesktop(page), 'Control inline solo en desktop')
    await page.goto('/buscar?servicio=baile')
    await urlExpect(ELIANA(page)).toBeVisible()
    const min = page.getByRole('main').getByRole('spinbutton').first()
    if ((await min.count()) === 0) test.skip(true, 'sin input numérico')
    await min.fill('1')
    await min.blur()
    await urlExpect(page).toHaveURL(/servicio=baile/)
    await expect(page).toHaveURL(/precioMin=1/)
  })
})

test.describe('Búsqueda: puntos de entrada', () => {
  test.describe.configure({ timeout: 120_000 })

  test('home: buscador hero por rubro navega a /buscar?categoria= y lista profesionales', async ({ page, request }) => {
    const errors = trackErrors(page)
    const cats = (await (await request.get('/api/categorias')).json()) as Array<{ name: string; slug: string }>
    test.skip(cats.length === 0, 'Sin categorías')
    await page.goto('/')
    const hero = page.locator('main').first()
    await hero.getByRole('combobox', { name: 'Rubro de servicios' }).first().click()
    await page.getByRole('option', { name: cats[0].name, exact: true }).first().click()
    await hero.getByRole('button', { name: /^Buscar$/ }).first().click()
    await urlExpect(page).toHaveURL(new RegExp(`/buscar\\?.*categoria=${encodeURIComponent(cats[0].slug)}`))
    await urlExpect(page.getByTestId('buscar-titulo')).toContainText(`Servicios de ${cats[0].name}`)
    expect(errors).toEqual([])
  })

  test('home: el hero ya no ofrece texto libre', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('main').first().getByPlaceholder('¿Qué servicio buscás?')).toHaveCount(0)
    await expect(page.locator('main').first().getByRole('combobox', { name: 'Rubro de servicios' }).first()).toBeVisible()
  })

  test('/buscar?servicio= con acento, espacios y caracteres especiales no rompe y queda codificado', async ({ page }) => {
    await page.goto('/buscar?servicio=' + encodeURIComponent("  báile  "))
    await urlExpect(ELIANA(page)).toBeVisible()
    const special = "a&b=c#d %_ ' OR 1=1 💃"
    const res = await page.goto('/buscar?servicio=' + encodeURIComponent(special))
    expect(res?.status()).toBe(200)
    expect(new URL(page.url()).searchParams.get('servicio')).toBe(special)
    await urlExpect(page.getByTestId('buscar-titulo')).toBeVisible()
    await expect(page.getByText('Application error')).toHaveCount(0)
  })

  test('home: buscar sin rubro elegido no rompe', async ({ page }) => {
    await page.goto('/')
    await page.locator('main').first().getByRole('button', { name: /^Buscar$/ }).first().click()
    await expect(page.getByText('Application error')).toHaveCount(0)
  })

  test('navbar: elegir un rubro desde /buscar navega con categoria', async ({ page, request }) => {
    test.skip(!isDesktop(page), 'Navbar inline solo en desktop')
    const cats = (await (await request.get('/api/categorias')).json()) as Array<{ name: string; slug: string }>
    test.skip(cats.length === 0, 'Sin categorías')
    await page.goto('/buscar')
    await page.locator('nav').first().getByRole('combobox', { name: 'Rubro de servicios' }).first().click()
    await page.getByRole('option', { name: cats[0].name, exact: true }).first().click()
    await page.locator('nav').first().getByRole('button', { name: 'Buscar', exact: true }).click()
    await urlExpect(page).toHaveURL(new RegExp(`categoria=${encodeURIComponent(cats[0].slug)}`))
  })

  test('categoría: tarjeta/enlace por categoría abre /buscar?categoria=slug sin error', async ({ page, request }) => {
    const cats = (await (await request.get('/api/categorias')).json()) as Array<{ slug: string; name: string }>
    for (const c of cats.slice(0, 5)) {
      const res = await page.goto(`/buscar?categoria=${encodeURIComponent(c.slug)}`)
      expect(res?.status()).toBe(200)
      await urlExpect(page.getByTestId('buscar-titulo')).toBeVisible()
      await expect(page.getByText('Application error')).toHaveCount(0)
    }
  })

  test('home: clic en una categoría navega a /buscar?categoria=', async ({ page }) => {
    await page.goto('/')
    const link = page.locator('a[href^="/buscar?categoria="]').first()
    await link.scrollIntoViewIfNeeded()
    const href = await link.getAttribute('href')
    expect(href).toMatch(/^\/buscar\?categoria=.+/)
    await page.goto(href!)
    await urlExpect(page.getByTestId('buscar-titulo')).toBeVisible()
  })

  test('/search?q=baile redirige a /buscar y encuentra a Eliana', async ({ page }) => {
    await page.goto('/search?q=baile')
    await urlExpect(page).toHaveURL(/\/buscar\?.*servicio=baile/)
    await urlExpect(ELIANA(page)).toBeVisible()
  })

  test('/search?q= con acentos y espacios codificados', async ({ page }) => {
    await page.goto('/search?q=b%C3%A1ile%20y%20danza')
    await urlExpect(page).toHaveURL(/\/buscar\?/)
    await urlExpect(ELIANA(page)).toBeVisible()
  })

  test('/search sin q redirige a /buscar', async ({ page }) => {
    await page.goto('/search')
    await urlExpect(page).toHaveURL(/\/buscar$/)
  })

  test('/search/baile redirige a /buscar?servicio=baile y encuentra a Eliana (causa raíz de producción)', async ({ page }) => {
    await page.goto('/search/baile')
    await urlExpect(page).toHaveURL(/\/buscar\?servicio=baile/)
    await urlExpect(ELIANA(page)).toBeVisible()
  })

  for (const q of ['B%C3%A1ile', 'bailarina', 'baile%20y%20danza']) {
    test(`/search/${q} encuentra a Eliana`, async ({ page }) => {
      await page.goto(`/search/${q}`)
      await urlExpect(page).toHaveURL(/\/buscar\?/)
      await urlExpect(ELIANA(page)).toBeVisible()
    })
  }

  test('/search/[query] conserva filtros y soporta kw', async ({ page }) => {
    await page.goto('/search/baile?barrio=CABA&sort=precio_asc')
    await urlExpect(page).toHaveURL(/servicio=baile/)
    await expect(page).toHaveURL(/barrio=CABA/)
    await expect(page).toHaveURL(/sort=precio_asc/)
    await page.goto('/search/x?kw=baile,danza')
    await urlExpect(page).toHaveURL(/servicio=baile\+danza|servicio=baile%20danza/)
    await urlExpect(ELIANA(page)).toBeVisible()
  })

  test('/search/[query] con "%" mal codificado, emojis y SQL no da 500', async ({ page }) => {
    for (const q of ['%', '%E0%A4%A', '%F0%9F%92%83', "'%20OR%201%3D1", '%2e%2e']) {
      const res = await page.goto(`/search/${q}`)
      expect(res?.status(), q).toBeLessThan(500)
      await expect(page.getByText('Application error')).toHaveCount(0)
    }
  })

  test('/explore?q=baile carga sin error', async ({ page }) => {
    const errors = trackErrors(page)
    const res = await page.goto('/explore?q=baile')
    expect(res?.status()).toBe(200)
    await expect(page.getByText('Application error')).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('chatbot: el link de búsqueda /buscar existe y carga', async ({ page }) => {
    const res = await page.goto('/buscar')
    expect(res?.status()).toBe(200)
  })
})

test.describe('Búsqueda: navegación y layout', () => {
  test.describe.configure({ timeout: 120_000 })

  test('back/forward conservan la query', async ({ page }) => {
    await page.goto('/buscar?servicio=baile')
    await urlExpect(ELIANA(page)).toBeVisible()
    await page.goto('/buscar?servicio=zzzxqwy')
    await urlExpect(VACIO(page)).toBeVisible()
    await page.goBack()
    await urlExpect(page).toHaveURL(/servicio=baile/)
    await urlExpect(ELIANA(page)).toBeVisible()
    await page.goForward()
    await urlExpect(page).toHaveURL(/servicio=zzzxqwy/)
    await urlExpect(VACIO(page)).toBeVisible()
  })

  test('recargar conserva resultado', async ({ page }) => {
    await page.goto('/buscar?servicio=baile')
    await page.reload()
    await urlExpect(ELIANA(page)).toBeVisible()
  })

  test('no hay paginación: todos los resultados en una página, sin controles de página', async ({ page }) => {
    await page.goto('/buscar?servicio=baile&page=2')
    await urlExpect(ELIANA(page)).toBeVisible()
    await expect(page.getByRole('navigation', { name: /paginaci/i })).toHaveCount(0)
  })

  test('contador de resultados acompaña al término', async ({ page }) => {
    await page.goto('/buscar?servicio=baile')
    await urlExpect(ELIANA(page)).toBeVisible()
    await expect(page.getByText(/\d+ resultados?/).first()).toBeVisible()
  })

  test('layout sin overflow horizontal con resultado y con vacío', async ({ page }) => {
    for (const q of ['baile', 'zzzxqwy']) {
      await page.goto(`/buscar?servicio=${q}`)
      await urlExpect(page.getByTestId('buscar-titulo')).toBeVisible()
      await page.waitForLoadState('networkidle').catch(() => {})
      await expectNoHorizontalOverflow(page)
    }
  })

  test('la tarjeta de Eliana enlaza a su perfil público', async ({ page }) => {
    await page.goto('/buscar?servicio=baile')
    await urlExpect(ELIANA(page)).toBeVisible()
    const link = page.locator('a[href]').filter({ has: ELIANA(page) }).first()
    const href = await link.getAttribute('href')
    expect(href).toMatch(/^\/[^/]+/)
    const res = await page.goto(href!)
    expect(res?.status()).toBe(200)
  })

  test('captura de evidencia', async ({ page }, testInfo) => {
    await page.goto('/buscar?servicio=baile')
    await urlExpect(ELIANA(page)).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath(`buscar-baile-${isDesktop(page) ? '1280' : '375'}.png`), fullPage: false })
  })
})
