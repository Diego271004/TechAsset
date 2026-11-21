import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// jsdom no aplica las media queries, así que se lee el CSS: en móvil el encabezado de la tabla no se ve y NO debe recibir el foco.
const css = readFileSync(resolve(__dirname, 'TableList.module.css'), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
)
const bloqueMovil = (() => {
  const inicio = css.indexOf('@media (max-width: 767px)')
  let nivel = 0
  for (let i = css.indexOf('{', inicio); i < css.length; i += 1) {
    if (css[i] === '{') nivel += 1
    if (css[i] === '}') nivel -= 1
    if (nivel === 0) return css.slice(inicio, i + 1)
  }
  return ''
})()
const reglaDelEncabezado = bloqueMovil.match(/\.tabla thead\s*\{([^}]*)\}/)?.[1] ?? ''

describe('TableList en móvil: el encabezado oculto no recibe el foco', () => {
  it('existe la regla del encabezado dentro del bloque de móvil', () => {
    expect(bloqueMovil).not.toBe('')
    expect(reglaDelEncabezado).not.toBe('')
  })

  it('el encabezado se oculta con display: none (sale del orden de Tab)', () => {
    expect(reglaDelEncabezado).toMatch(/display:\s*none/)
  })

  it('no se oculta con clip ni con tamaño de 1 px (dejaría los botones de ordenar enfocables e invisibles, WCAG 2.4.7)', () => {
    expect(reglaDelEncabezado).not.toMatch(/clip\s*:/)
    expect(reglaDelEncabezado).not.toMatch(/width:\s*1px/)
  })
})
