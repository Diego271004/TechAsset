import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = resolve(__dirname, '..')
const css = (ruta) => readFileSync(join(SRC, ruta), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const fuente = (ruta) => readFileSync(join(SRC, ruta), 'utf8')
const regla = (texto, selector) => {
  const escapado = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const m = texto.match(new RegExp(`(?:^|[}\\s])${escapado}\\s*\\{([^}]*)\\}`))
  expect(m, `no existe la regla ${selector}`).not.toBeNull()
  return m[1].replace(/\s+/g, ' ').trim()
}

describe('encabezado de la landing', () => {
  const landing = css('pages/LandingPage.module.css')

  it('pasa a dos filas ordenadas en vez de apretarse, y las acciones se alinean a la derecha', () => {
    expect(regla(landing, '.cabecera')).toContain('flex-wrap: wrap')
    expect(regla(landing, '.acciones')).toContain('flex-wrap: wrap')
    expect(regla(landing, '.acciones')).toContain('justify-content: flex-end')
  })

  it('«Iniciar sesión» no se parte: una sola línea y ancho mínimo en rem', () => {
    const entrar = regla(landing, '.entrar')
    expect(entrar).toContain('white-space: nowrap')
    expect(entrar).toMatch(/min-width: \d+(\.\d+)?rem/)
  })

  it('el logo hace UN solo balanceo corto al cargar (máximo 2 s, una vez) y solo sin «reducir movimiento»', () => {
    const bloque = landing.match(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\.marca \{([^}]*)\}/,
    )
    expect(
      bloque,
      'el balanceo debe estar dentro de prefers-reduced-motion: no-preference',
    ).not.toBeNull()
    const animacion = bloque[1].match(
      /animation:\s*balanceoUnico\s+([\d.]+)s\s+ease-in-out\s+(\S+)/,
    )
    expect(animacion, 'falta la animación balanceoUnico').not.toBeNull()
    expect(parseFloat(animacion[1])).toBeLessThanOrEqual(2)
    expect(animacion[2]).toBe('1') // una vez, no infinite
    expect(bloque[1]).not.toMatch(/infinite/)
  })
})

describe('login: nada se coloca sobre la tarjeta', () => {
  const login = css('pages/LoginPage.module.css')

  it('las preferencias (tamaño de letra y tema) están en el flujo, sin posición absoluta', () => {
    const preferencias = regla(login, '.preferencias')
    expect(preferencias).not.toMatch(/position:\s*(absolute|fixed)/)
    expect(preferencias).toContain('justify-content: flex-end')
    expect(login).not.toMatch(/\.preferencias[^{]*\{[^}]*position:\s*absolute/)
  })

  it('la tarjeta tiene un ancho mínimo en rem para que los textos no se rompan con «Muy grande»', () => {
    expect(regla(login, '.tarjeta')).toMatch(/min-width: min\(100%, \d+(\.\d+)?rem\)/)
    expect(regla(login, '.contenido')).toContain('flex-direction: column')
  })
})

describe('estante de la landing', () => {
  const estante = css('components/EstanteriaViva/EstanteriaViva.module.css')

  it('la rejilla se mide en rem (cada columna, al menos 6 rem) para que «Mantenimiento» quepa entera', () => {
    expect(regla(estante, '.rejilla')).toMatch(/minmax\(max\(6rem,/)
    expect(estante).not.toMatch(/minmax\(\d+px/)
  })

  it('el panel deja arriba un margen (al menos 40 px) para la etiqueta colgante: no tapa el código de ninguna celda', () => {
    const relleno = regla(estante, '.armario').match(/padding:\s*(\d+)px/)
    expect(relleno, 'el panel debe declarar su relleno en px').not.toBeNull()
    expect(Number(relleno[1])).toBeGreaterThanOrEqual(40)
  })

  it('la etiqueta que cuelga del panel es un adorno: no recibe el puntero', () => {
    expect(regla(estante, '.etiquetaColgante')).toContain('pointer-events: none')
  })
})

describe('lo que crece con la letra tiene sitio para crecer', () => {
  it('el menú lateral se ensancha con la letra (en rem, con 240 px como mínimo) para que «Movimientos» quepa con «Muy grande»', () => {
    expect(css('styles/tokens.css')).toMatch(/--ancho-menu:\s*max\(\s*240px,\s*\d+(\.\d+)?rem\s*\)/)
    expect(regla(css('components/Layout/Layout.module.css'), '.textoOpcion')).toContain(
      'overflow-wrap: anywhere',
    )
  })

  it('el aviso de sesión se desplaza dentro de sí mismo si es más alto que la ventana (botones siempre al alcance)', () => {
    const cuadro = regla(css('components/ui/AvisoDeSesion.module.css'), '.cuadro')
    expect(cuadro).toMatch(/max-height: calc\(100d?vh - 2 \* var\(--espacio-2\)\)/)
    expect(cuadro).toContain('overflow-y: auto')
  })

  it('en «El sistema por dentro» el nombre de una barra no pisa su cifra en pantallas angostas', () => {
    const angosto = css('components/PorDentro/PorDentro.module.css')
    const bloque = angosto.slice(angosto.lastIndexOf('@media (max-width: 560px)'))
    expect(bloque).toMatch(/\.barras li > :first-child \{[^}]*overflow-wrap: anywhere/)
  })
})

describe('las ayudas ilustradas envuelven solas, sin puntos de corte en px', () => {
  const ayudas = css('components/ayuda/Ayudas.module.css')

  it('el código patrimonial y la leyenda de estados usan flex con wrap (no una rejilla de ancho fijo)', () => {
    for (const selector of ['.codigo', '.filaLeyenda']) {
      const reglaDe = regla(ayudas, selector)
      expect(reglaDe, selector).toContain('display: flex')
      expect(reglaDe, selector).toContain('flex-wrap: wrap')
    }
    expect(ayudas).not.toMatch(/grid-template-columns: 11rem/)
  })
})

describe('el movimiento de la marca solo vive donde la guía lo permite', () => {
  /** Todos los .jsx del proyecto que NO son pruebas. */
  const archivos = (carpeta) =>
    readdirSync(carpeta, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory()
        ? archivos(join(carpeta, e.name))
        : /\.jsx$/.test(e.name) && !/\.test\./.test(e.name)
          ? [join(carpeta, e.name)]
          : [],
    )

  it('MarcaAnimada solo se importa en el estante de la landing y en el panel del login; dentro del sistema la marca es estática', () => {
    const usan = archivos(SRC)
      .filter((ruta) => /import MarcaAnimada /.test(readFileSync(ruta, 'utf8')))
      .map((ruta) => relative(SRC, ruta).replaceAll('\\', '/'))
      .sort()

    expect(usan).toEqual(['components/EstanteriaViva/EstanteriaViva.jsx', 'pages/LoginPage.jsx'])
  })

  it('la portada de la landing ya no lleva un símbolo animado suelto', () => {
    expect(fuente('pages/LandingPage.jsx')).not.toMatch(/MarcaAnimada/)
  })
})
