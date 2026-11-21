import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = resolve(__dirname)
const leer = (ruta) => readFileSync(resolve(SRC, ruta), 'utf8')

/** Resuelve «./x» o «../x» a un archivo .js/.jsx existente (o null si no es un módulo del proyecto). */
function resolverImportacion(desde, especificador) {
  if (!especificador.startsWith('.')) return null
  const base = resolve(dirname(desde), especificador)
  return (
    [base, `${base}.js`, `${base}.jsx`].find((ruta) => /\.jsx?$/.test(ruta) && existsSync(ruta)) ??
    null
  )
}

/** Todos los módulos que se cargan de forma ESTÁTICA al importar `entrada` (las importaciones dinámicas no cuentan). */
function modulosEstaticos(entrada) {
  const vistos = new Set()
  const pendientes = [resolve(SRC, entrada)]
  while (pendientes.length > 0) {
    const archivo = pendientes.pop()
    if (vistos.has(archivo)) continue
    vistos.add(archivo)
    const codigo = readFileSync(archivo, 'utf8')
    for (const [, especificador] of codigo.matchAll(
      /^\s*(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]/gm,
    )) {
      const destino = resolverImportacion(archivo, especificador)
      if (destino) pendientes.push(destino)
    }
  }
  return [...vistos].map((ruta) => ruta.slice(SRC.length + 1).replaceAll('\\', '/'))
}

const SOLO_EN_RUTAS_PROTEGIDAS = [
  'components/Layout/Layout.jsx',
  'components/ui/AvisoDeSesion.jsx',
  'components/ui/AvisoDeBorrador.jsx',
  'hooks/useAvisoDeSesion.js',
  'hooks/useBorrador.js',
]

describe('carga diferida: el código de las rutas protegidas no se descarga en la landing ni en el login', () => {
  it.each(['pages/LandingPage.jsx', 'pages/LoginPage.jsx'])(
    '%s no importa de forma estática el aviso de sesión ni el borrador',
    (pagina) => {
      const cargados = modulosEstaticos(pagina)
      expect(cargados.length).toBeGreaterThan(5) // el recorrido funciona: encontró sus dependencias
      for (const protegido of SOLO_EN_RUTAS_PROTEGIDAS) expect(cargados).not.toContain(protegido)
    },
  )

  it('RutaProtegida carga AvisoDeSesion con React.lazy', () => {
    const codigo = leer('routes/RutaProtegida.jsx')
    expect(codigo).toMatch(/lazy\(\(\) => import\('\.\.\/components\/ui\/AvisoDeSesion\.jsx'\)\)/)
    expect(codigo).not.toMatch(/^import AvisoDeSesion/m)
  })

  it.each([
    'AyudaPage',
    'DashboardPage',
    'DevolucionPage',
    'EquipoFormPage',
    'EquiposPage',
    'MovimientosPage',
    'PrestamoFormPage',
    'PrestamosPage',
    'ReportesPage',
    'UsuarioFormPage',
    'UsuariosPage',
  ])('App carga %s (pantalla protegida) con React.lazy', (pagina) => {
    const codigo = leer('App.jsx')
    expect(codigo).toContain(`lazy(() => import('./pages/${pagina}.jsx'))`)
    expect(codigo).not.toMatch(new RegExp(`^import ${pagina} `, 'm'))
  })

  it('App carga el Layout (menú y barra) con React.lazy', () => {
    const codigo = leer('App.jsx')
    expect(codigo).toContain("lazy(() => import('./components/Layout/Layout.jsx'))")
    expect(codigo).not.toMatch(/^import Layout /m)
  })

  it('las pantallas diferidas tienen una pantalla de carga mientras llegan', () => {
    expect(leer('App.jsx')).toMatch(/<Suspense fallback=\{<PantallaDeCarga \/>\}>/)
  })
})
