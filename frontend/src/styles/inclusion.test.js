import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = resolve(__dirname, '..')
const leer = (ruta) => readFileSync(join(SRC, ruta), 'utf8')
const css = (ruta) => leer(ruta).replace(/\/\*[\s\S]*?\*\//g, '')
const html = readFileSync(resolve(SRC, '../index.html'), 'utf8')

const luminancia = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const razon = (a, b) => {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (claro + 0.05) / (oscuro + 0.05)
}
const tokensDe = (texto) =>
  Object.fromEntries(
    [...texto.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)].map(([, n, h]) => [n, h]),
  )

describe('tamaño de letra', () => {
  const global = css('styles/global.css')

  it('«grande» y «muy grande» cambian el tamaño de la raíz (todo el texto está en rem)', () => {
    expect(global).toMatch(/:root\[data-letra='grande'\]\s*\{\s*font-size:\s*125%/)
    expect(global).toMatch(/:root\[data-letra='muy-grande'\]\s*\{\s*font-size:\s*150%/)
  })

  it('ningún tamaño de texto de la aplicación está fijado en píxeles (así la raíz los escala)', () => {
    const ruta = (r) => join(SRC, r)
    const archivos = [
      'styles/tokens.css',
      'styles/global.css',
      'components/ui/TamanoDeLetra.module.css',
    ]
    for (const archivo of archivos) {
      expect(readFileSync(ruta(archivo), 'utf8'), archivo).not.toMatch(/font-size:\s*[\d.]+px/)
    }
  })

  it('en las tarjetas de móvil una palabra larga se parte (overflow-wrap: anywhere) y no empuja la página fuera de la pantalla', () => {
    const tabla = css('components/ui/TableList.module.css')
    const movil = tabla.slice(tabla.indexOf('@media (max-width: 767px)'))
    expect(movil).toMatch(/\.tabla td \{[^}]*overflow-wrap: anywhere/)
  })

  it('las columnas del estante de Inicio se miden en rem para crecer con la letra (si no, «Mantenimiento» se corta)', () => {
    const estante = css('components/EstanteDeInicio/EstanteDeInicio.module.css')
    expect(estante).not.toMatch(/minmax\(\d+px/)
    expect(estante).toMatch(/minmax\(6\.5rem, 1fr\)/)
  })

  it('index.html aplica el tamaño guardado antes de pintar, solo con valores válidos', () => {
    expect(html).toContain("localStorage.getItem('techasset.letra')")
    expect(html).toMatch(/letra === 'grande' \|\| letra === 'muy-grande'/)
  })
})

describe('tema según el sistema operativo', () => {
  it('index.html consulta prefers-color-scheme solo si la persona no eligió un tema', () => {
    expect(html).toContain('(prefers-color-scheme: dark)')
    expect(html).toMatch(/tema === 'oscuro' \|\| \(tema !== 'claro' && oscuroDelSistema\)/)
  })
})

describe('alto contraste', () => {
  const contraste = css('styles/contraste.css')
  const claros = tokensDe(css('styles/tokens.css').split(":root[data-tema='oscuro']")[0])
  const oscuros = tokensDe(css('styles/tokens.css').split(":root[data-tema='oscuro']")[1])
  const bloqueClaro = tokensDe(contraste.split(":root[data-tema='oscuro']")[0])
  const bloqueOscuro = tokensDe(contraste.split(":root[data-tema='oscuro']")[1])

  it('se importa después de tokens.css y de global.css', () => {
    const main = leer('main.jsx')
    expect(main.indexOf('./styles/contraste.css')).toBeGreaterThan(
      main.indexOf('./styles/tokens.css'),
    )
    expect(main.indexOf('./styles/contraste.css')).toBeGreaterThan(
      main.indexOf('./styles/global.css'),
    )
  })

  it('responde a prefers-contrast: more y a forced-colors: active', () => {
    expect(contraste).toContain('@media (prefers-contrast: more)')
    expect(contraste).toContain('@media (forced-colors: active)')
  })

  it.each([
    ['claro', bloqueClaro, claros],
    ['oscuro', bloqueOscuro, oscuros],
  ])(
    'tema %s: bordes y texto secundario llegan a 7:1 sobre la tarjeta y el fondo (WCAG 1.4.6)',
    (_n, alto, base) => {
      const superficie = base['--color-superficie'] ?? claros['--color-superficie']
      const fondo = base['--color-fondo'] ?? claros['--color-fondo']
      for (const token of ['--color-borde', '--color-borde-control', '--color-texto-suave']) {
        expect(alto[token], `falta ${token}`).toBeDefined()
        expect(razon(alto[token], superficie), `${token} sobre la tarjeta`).toBeGreaterThanOrEqual(
          7,
        )
        expect(razon(alto[token], fondo), `${token} sobre el fondo`).toBeGreaterThanOrEqual(7)
      }
    },
  )

  it('las barras de los gráficos se pintan con el resalte del sistema en colores forzados', () => {
    const barras = css('components/ui/BarrasHorizontales.module.css')
    expect(barras).toMatch(
      /@media \(forced-colors: active\)\s*\{\s*\.barra\s*\{[^}]*background:\s*Highlight/,
    )
  })
})
