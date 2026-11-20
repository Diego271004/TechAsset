import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = resolve(__dirname, '..')
const css = (ruta) => readFileSync(join(SRC, ruta), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const escapar = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Declaraciones de la primera regla `selector { … }` (o de la que sigue a `desde`, para reglas dentro de @media). */
function regla(texto, selector, desde = '') {
  const inicio = desde ? texto.indexOf(desde) : 0
  expect(inicio, `no existe ${desde}`).toBeGreaterThanOrEqual(0)
  const resto = texto.slice(inicio)
  const m = resto.match(new RegExp(`(?:^|[}\\s,])${escapar(selector)}\\s*(?:,[^{]*)?\\{([^}]*)\\}`))
  expect(m, `no existe la regla ${selector}`).not.toBeNull()
  return m[1].replace(/\s+/g, ' ').trim()
}

// ---------------------------------------------------------------- Contraste (WCAG 1.4.3 y 1.4.11)
// El archivo de tokens trae el tema claro y, al final, el oscuro (:root[data-tema='oscuro']): se leen por separado.
const [TOKENS_CLAROS, TOKENS_OSCUROS] = css('styles/tokens.css').split(":root[data-tema='oscuro']")
const leerTokens = (texto) =>
  Object.fromEntries(
    [...texto.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)].map(([, nombre, hex]) => [
      nombre,
      hex,
    ]),
  )
const tokens = leerTokens(TOKENS_CLAROS)
const oscuros = { ...tokens, ...leerTokens(TOKENS_OSCUROS) }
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

describe('contraste de los tokens', () => {
  it.each(['error', 'exito', 'aviso', 'info'])(
    'el texto de estado %s llega a 4.5:1 sobre su fondo',
    (estado) => {
      expect(
        razon(tokens[`--color-${estado}`], tokens[`--fondo-${estado}`]),
      ).toBeGreaterThanOrEqual(4.5)
    },
  )

  it('el límite de los campos (--color-borde-control) llega a 3:1 sobre la tarjeta blanca y sobre el fondo de la página', () => {
    expect(tokens['--color-borde-control'], 'falta el token --color-borde-control').toBeDefined()
    expect(
      razon(tokens['--color-borde-control'], tokens['--color-superficie']),
    ).toBeGreaterThanOrEqual(3)
    expect(razon(tokens['--color-borde-control'], tokens['--color-fondo'])).toBeGreaterThanOrEqual(
      3,
    )
  })

  it('el anillo de foco llega a 3:1 sobre la tarjeta blanca y sobre el fondo gris de la página', () => {
    expect(razon(tokens['--color-foco'], tokens['--color-superficie'])).toBeGreaterThanOrEqual(3)
    expect(razon(tokens['--color-foco'], tokens['--color-fondo'])).toBeGreaterThanOrEqual(3)
  })

  it('el anillo de foco es el acento de la marca', () => {
    expect(tokens['--color-foco'].toLowerCase()).toBe(tokens['--color-acento'].toLowerCase())
  })

  it('sobre el menú oscuro el foco usa el anillo claro (3:1)', () => {
    expect(
      razon(tokens['--color-foco-sobre-oscuro'], tokens['--color-menu']),
    ).toBeGreaterThanOrEqual(3)
    expect(regla(css('components/Layout/Layout.module.css'), '.menu :focus-visible')).toContain(
      'outline-color: var(--color-foco-sobre-oscuro)',
    )
  })

  it('los campos y el botón secundario dibujan su límite con el token de 3:1', () => {
    expect(regla(css('components/ui/CampoFormulario.module.css'), '.caja')).toContain(
      'border: 1px solid var(--color-borde-control)',
    )
    expect(regla(css('components/ui/Button.module.css'), '.secundario')).toContain(
      'border-color: var(--color-borde-control)',
    )
  })
})

// ---------------------------------------------------------------- Movimiento reducido (WCAG 2.3.3)
describe('prefers-reduced-motion', () => {
  it('apaga las animaciones (también las infinitas, como el spinner) en lugar de acelerarlas', () => {
    const reducido = regla(css('styles/global.css'), '*', '@media (prefers-reduced-motion: reduce)')
    expect(reducido).toContain('animation: none !important')
    expect(reducido).toContain('transition: none !important')
  })
})

describe('reflujo en pantallas angostas', () => {
  it('la columna del login no crece más que la pantalla', () => {
    expect(
      regla(css('pages/LoginPage.module.css'), '.pagina', '@media (max-width: 860px)'),
    ).toContain('grid-template-columns: minmax(0, 1fr)')
  })

  it('el encabezado del menú se ajusta en lugar de empujar el botón fuera de la pantalla', () => {
    expect(regla(css('components/Layout/Layout.module.css'), '.cabecera')).toContain(
      'flex-wrap: wrap',
    )
  })

  it('los títulos parten palabras largas en lugar de desbordar', () => {
    expect(regla(css('styles/global.css'), 'h1')).toContain('overflow-wrap: anywhere')
  })
})

// ---------------------------------------------------------------- Objetivos táctiles (regla del proyecto: 44 px)
describe('objetivos táctiles de 44 px', () => {
  it('el control interior de un campo llena la caja de 44 px (no deja 1 px muerto en el borde)', () => {
    const control = regla(css('components/ui/CampoFormulario.module.css'), '.control')
    expect(control).toContain('min-height: var(--alto-control)')
    expect(control).toContain('margin: -1px')
  })

  it('"Mostrar / Ocultar contraseña" mide 44 px de alto', () => {
    expect(regla(css('components/ui/PasswordInput.module.css'), '.alternar')).toContain(
      'min-height: var(--alto-control)',
    )
  })

  it('el interruptor Activo tiene un área táctil de 44 px', () => {
    expect(regla(css('components/ui/InterruptorActivo.module.css'), '.interruptor')).toContain(
      'height: var(--alto-control)',
    )
  })

  it('los enlaces de las páginas de error miden 44 px de alto', () => {
    expect(regla(css('pages/ErrorRutaPage.module.css'), '.volver')).toContain(
      'min-height: var(--alto-control)',
    )
  })
})

describe('listados en móvil', () => {
  it('cada registro se separa del siguiente con una banda visible, no con una línea de 1 px', () => {
    // Cada registro es una tarjeta con su borde y 8 px de aire hasta la siguiente (no una línea de 1 px).
    const tarjeta = css('components/ui/TableList.module.css')
      .match(/\.tabla tr \{[^}]*\}/g)
      ?.at(-1)
    expect(tarjeta).toMatch(/border: 1px solid var\(--color-borde\)/)
    expect(tarjeta).toMatch(/margin: 0 0 var\(--espacio-1\)/)
  })

  it('el botón del encabezado de un listado puede partir su texto en lugar de salirse de la pantalla', () => {
    expect(css('components/ui/PageHeader.module.css')).not.toMatch(/white-space:\s*nowrap/)
  })

  it('el interruptor Activo pasa su texto a otra línea cuando no cabe', () => {
    expect(regla(css('components/ui/InterruptorActivo.module.css'), '.grupo')).toContain(
      'flex-wrap: wrap',
    )
  })
})

describe('indicadores y pie de lista', () => {
  it('un valor de texto de una tarjeta (el nombre de un ambiente) es más chico que un número y parte las palabras largas', () => {
    const regla1 = regla(css('components/ui/CardIndicador.module.css'), '.valorTexto')
    expect(regla1).toContain('font-size: 1.25rem')
    expect(regla1).toContain('overflow-wrap: anywhere')
  })

  it('el pie «Mostrando N de N» tiene margen por todos lados', () => {
    expect(regla(css('components/PieDeLista/PieDeLista.module.css'), '.resumen')).toMatch(
      /padding: var\(--espacio-2\)(;|$)/,
    )
  })
})

describe('migas de pan: objetivo táctil', () => {
  it('cada enlace de las migas mide al menos 44 x 44 px, también uno corto como «Inicio» (medido: 40 x 44 antes)', () => {
    const migas = regla(css('components/Layout/Topbar.module.css'), '.migas a')
    expect(migas).toContain('min-width: var(--alto-control)')
    expect(migas).toContain('min-height: var(--alto-control)')
  })
})

describe('reflujo a 188 px (zoom del 200 %): textos largos y migas', () => {
  const campo = css('components/ui/CampoFormulario.module.css')

  it('la ayuda, el error y el aviso de un campo parten las palabras largas (el ejemplo del correo desbordaba el login a 188 px)', () => {
    expect(regla(campo, '.ayuda')).toContain('overflow-wrap: anywhere')
    // «.error» y «.aviso» comparten una regla de lista de selectores: se comprueba su texto.
    expect(campo).toMatch(/\.error,\s*\.aviso\s*\{[^}]*overflow-wrap:\s*anywhere/)
  })

  it('en móvil el enlace de una miga no se encoge (medía 15 px) y el recorte con puntos suspensivos es del nombre de la página actual', () => {
    const topbar = css('components/Layout/Topbar.module.css')
    const enlace = regla(topbar, '.migas a', '@media (max-width: 767px)')
    expect(enlace).toContain('flex-shrink: 0')
    expect(enlace).not.toContain('min-width: 0')
    expect(regla(topbar, '.migas li span', '@media (max-width: 767px)')).toContain(
      'text-overflow: ellipsis',
    )
  })

  it('el login reduce el relleno de la tarjeta en pantallas angostas', () => {
    const login = css('pages/LoginPage.module.css')
    expect(regla(login, '.tarjeta', '@media (max-width: 860px)')).toContain(
      'padding: var(--espacio-3) var(--espacio-2)',
    )
  })
})

describe('reflujo a 188 px: rejillas con mínimo de columna', () => {
  it('los indicadores nunca piden una columna más ancha que el espacio disponible (min(180px, 100%))', () => {
    expect(css('components/GrupoDeIndicadores/GrupoDeIndicadores.module.css')).toContain(
      'minmax(min(180px, 100%), 1fr)',
    )
  })
})

describe('barra superior: el enlace de regreso es solo de móvil', () => {
  const topbar = css('components/Layout/Topbar.module.css')

  it('en escritorio el enlace «‹ Padre» está oculto y la regla gana a «.migas a» (defecto visto en Detalle y Nuevo préstamo a 1280 px: salían el enlace y la miga a la vez)', () => {
    expect(regla(topbar, '.migas .enlaceRegresoMovil')).toContain('display: none')
    expect(topbar.slice(0, topbar.indexOf('@media'))).not.toMatch(/(^|\n)\.enlaceRegresoMovil\s*\{/)
  })

  it('en móvil (≤ 480 px) se muestra con una regla de igual o mayor especificidad que «.migas a»', () => {
    expect(regla(topbar, '.migas .enlaceRegresoMovil', '@media (max-width: 480px)')).toContain(
      'display: inline-flex',
    )
  })
})

describe('menú lateral contraído: ocupa todo el alto y no muestra la barra del sistema', () => {
  const layout = css('components/Layout/Layout.module.css')

  it('el menú contraído no declara «flex»: dentro de una columna lo aplicaría al alto y lo dejaría de 80 px con los iconos recortados', () => {
    const regla1 = regla(layout, ".menu[data-colapsado='true']", '@media (min-width: 768px)')
    expect(regla1).not.toMatch(/(^|;)\s*flex\s*:/)
    expect(regla1).toContain('width: var(--ancho-menu-colapsado)')
  })

  it('el menú ocupa el alto de la ventana y su barra de desplazamiento es fina y translúcida (oculta si está contraído)', () => {
    expect(layout).toMatch(/\.menu \{[^}]*scrollbar-width: thin/)
    expect(layout).toMatch(/\.menu \{[^}]*scrollbar-color: var\(--trazo-marca\) transparent/)
    expect(layout).toMatch(/\.menu\[data-colapsado='true'\] \{\s*scrollbar-width: none/)
    expect(layout).toMatch(/\.menu\[data-colapsado='true'\]::-webkit-scrollbar \{\s*display: none/)
  })
})

describe('modo oscuro: contraste AA de cada par texto/fondo y de los componentes', () => {
  const razonOscura = (a, b) => razon(oscuros[a], oscuros[b])
  const SUPERFICIES = [
    '--color-superficie',
    '--color-fondo',
    '--fondo-neutro',
    '--fondo-encabezado-tabla',
  ]

  it.each(SUPERFICIES)(
    'el texto, el texto suave y el título llegan a 4,5:1 sobre %s',
    (superficie) => {
      for (const texto of ['--color-texto', '--color-texto-suave', '--texto-marino'])
        expect(
          razonOscura(texto, superficie),
          `${texto} sobre ${superficie}`,
        ).toBeGreaterThanOrEqual(4.5)
    },
  )

  it.each(['--color-superficie', '--color-fondo', '--fondo-seleccion', '--fondo-info'])(
    'el azul de enlaces y bordes (--color-primario) llega a 4,5:1 sobre %s',
    (superficie) => {
      expect(razonOscura('--color-primario', superficie)).toBeGreaterThanOrEqual(4.5)
    },
  )

  it.each(['exito', 'error', 'aviso', 'info'])(
    'el texto de estado %s llega a 4,5:1 sobre su fondo y sobre la superficie',
    (estado) => {
      expect(razonOscura(`--color-${estado}`, `--fondo-${estado}`)).toBeGreaterThanOrEqual(4.5)
      expect(razonOscura(`--color-${estado}`, '--color-superficie')).toBeGreaterThanOrEqual(4.5)
    },
  )

  it.each(['primario', 'exito', 'error', 'aviso'])(
    'el relleno %s lleva texto blanco a 4,5:1 y se distingue de la superficie a 3:1',
    (nombre) => {
      expect(razon('#ffffff', oscuros[`--relleno-${nombre}`])).toBeGreaterThanOrEqual(4.5)
      expect(razonOscura(`--relleno-${nombre}`, '--color-superficie')).toBeGreaterThanOrEqual(3)
      expect(razonOscura(`--relleno-${nombre}`, '--color-fondo')).toBeGreaterThanOrEqual(3)
    },
  )

  it('el límite de un campo y el anillo de foco llegan a 3:1 sobre la superficie y sobre el fondo', () => {
    for (const fondo of ['--color-superficie', '--color-fondo']) {
      expect(razonOscura('--color-borde-control', fondo)).toBeGreaterThanOrEqual(3)
      expect(razonOscura('--color-foco', fondo)).toBeGreaterThanOrEqual(3)
    }
  })

  it('el tema oscuro redefine todos los colores de texto, superficie, borde y estado del claro (salvo los de la marca, que no cambian)', () => {
    const MARCA = [
      '--color-marino',
      '--color-titulo',
      '--color-celeste',
      '--color-dorado',
      '--color-sobre-oscuro',
      '--color-foco-sobre-oscuro',
      '--color-etiqueta-menu',
    ]
    const claros = Object.keys(tokens).filter(
      (nombre) =>
        /^--(color|fondo|texto|relleno)-/.test(nombre) &&
        !MARCA.includes(nombre) &&
        nombre !== '--fondo-chip-login',
    )
    const definidos = new Set(Object.keys(leerTokens(TOKENS_OSCUROS)))
    expect(claros.filter((nombre) => !definidos.has(nombre))).toEqual([])
  })

  it('declara color-scheme: dark para que los campos de fecha, la barra de desplazamiento y los controles nativos se oscurezcan', () => {
    expect(TOKENS_OSCUROS).toContain('color-scheme: dark')
  })
})
