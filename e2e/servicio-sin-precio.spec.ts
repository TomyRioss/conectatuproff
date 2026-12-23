import { test, expect } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { createElement, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'

// Tarjeta de servicio con y sin precio. No usa navegador ni base de datos:
// renderiza ServiceCard en el proceso del test.
// El transform de Playwright reemplaza el JSX por objetos propios que react-dom
// no puede renderizar, por eso los archivos del proyecto se compilan con typescript.

const root = path.resolve(__dirname, '..')
const nodeRequire = createRequire(__filename)
const cache = new Map<string, unknown>()

// FavoriteButton necesita el router de Next y no depende del precio.
const stubs: Record<string, unknown> = {
  './FavoriteButton': { FavoriteButton: () => null },
}

function loadSource(file: string): unknown {
  if (cache.has(file)) return cache.get(file)
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    fileName: file,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  })
  const mod = { exports: {} as unknown }
  cache.set(file, mod.exports)
  const localRequire = (id: string): unknown => {
    if (id in stubs) return stubs[id]
    if (!id.startsWith('@/') && !id.startsWith('.')) return nodeRequire(id)
    const base = id.startsWith('@/') ? path.join(root, id.slice(2)) : path.resolve(path.dirname(file), id)
    const target = [`${base}.tsx`, `${base}.ts`, path.join(base, 'index.ts')].find((f) => existsSync(f))
    if (!target) throw new Error(`No se pudo resolver ${id} desde ${file}`)
    return loadSource(target)
  }
  new Function('require', 'module', 'exports', outputText)(localRequire, mod, mod.exports)
  cache.set(file, mod.exports)
  return mod.exports
}

function renderCard(price: number | string | null, serviceType: 'CLASE' | 'SESION' = 'SESION') {
  const { ServiceCard } = loadSource(path.join(root, 'components/profesionales/ServiceCard.tsx')) as {
    ServiceCard: ComponentType<Record<string, unknown>>
  }
  return renderToStaticMarkup(
    createElement(ServiceCard, {
      handle: 'pro-prueba',
      service: {
        id: 'srv-1',
        title: 'Servicio de prueba',
        description: null,
        price,
        currency: 'ARS',
        durationMin: 60,
        imageUrl: null,
        serviceType,
      },
    }),
  )
}

// Solo el texto visible: evita coincidencias con clases o URLs.
const textOf = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

const UNITS = [
  { serviceType: 'SESION', unit: 'sesión' },
  { serviceType: 'CLASE', unit: 'clase' },
] as const

for (const { serviceType, unit } of UNITS) {
  test(`ServiceCard sin precio (${unit}): "Consultar precio", sin "por ${unit}" ni "Agendar"`, () => {
    const html = renderCard(null, serviceType)
    const text = textOf(html)

    expect(text).toContain('Consultar precio')
    expect(text).toContain('Ver detalle')
    expect(text).not.toMatch(/por (sesión|clase)/i)
    expect(text).not.toContain('Agendar')
    expect(text).not.toContain('$')
    expect(html).not.toContain('/agendar')
    expect(html).toContain('href="/pro-prueba/servicios/srv-1"')
  })

  test(`ServiceCard con precio (${unit}): precio, "por ${unit}" y "Agendar"`, () => {
    const html = renderCard(15000, serviceType)
    const text = textOf(html)

    expect(text).toContain('$15.000')
    expect(text).toContain(`por ${unit}`)
    expect(text).toContain('Agendar')
    expect(text).toContain('Ver detalle')
    expect(text).not.toContain('Consultar precio')
    expect(html).toContain('href="/perfil/profesional/pro-prueba/agendar?service=srv-1"')
  })
}

// "0" no es "sin precio": conserva el render previo (importe vacío, unidad y "Agendar").
test('ServiceCard con price "0": igual que antes, con "por sesión" y "Agendar"', () => {
  const html = renderCard('0')
  const text = textOf(html)

  expect(html).toContain('<p class="font-bold text-brand-violet"></p>')
  expect(text).toContain('por sesión')
  expect(text).toContain('Agendar')
  expect(text).not.toContain('Consultar precio')
  expect(text).not.toContain('$')
  expect(html).toContain('href="/perfil/profesional/pro-prueba/agendar?service=srv-1"')
})
