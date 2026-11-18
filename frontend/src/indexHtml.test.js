import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const html = readFileSync(resolve(__dirname, '../index.html'), 'utf8')
const luminancia = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

describe('index.html: aviso sin JavaScript', () => {
  const bloque = html.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1] ?? ''

  it('dice con claridad que TechAsset necesita JavaScript y qué hacer', () => {
    expect(bloque.replace(/\s+/g, ' ')).toContain(
      'TechAsset necesita JavaScript para funcionar. Actívalo en tu navegador e inténtalo de nuevo.',
    )
  })

  it('lleva su propio estilo en línea, con contraste AA (4,5:1) entre texto y fondo', () => {
    const color = bloque.match(/[^-]color:\s*(#[0-9a-f]{6})/i)?.[1]
    const fondo = bloque.match(/background:\s*(#[0-9a-f]{6})/i)?.[1]
    expect(color).toBeDefined()
    expect(fondo).toBeDefined()
    const [claro, oscuro] = [luminancia(color), luminancia(fondo)].sort((a, b) => b - a)
    expect((claro + 0.05) / (oscuro + 0.05)).toBeGreaterThanOrEqual(4.5)
  })

  it('está dentro del body, antes del contenedor de la aplicación', () => {
    expect(html.indexOf('<noscript>')).toBeGreaterThan(html.indexOf('<body>'))
    expect(html.indexOf('</noscript>')).toBeLessThan(html.indexOf('id="root"'))
  })
})
