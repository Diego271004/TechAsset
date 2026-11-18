import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CATEGORIAS } from '../../constants/categorias.js'
import { ESTADOS_EQUIPO, ESTADOS_PRESTAMO } from '../../constants/estados.js'
import EstadoVacio from './EstadoVacio.jsx'
import EtiquetaCodigo from './EtiquetaCodigo.jsx'
import { Icono, NOMBRES_ICONO } from './Icono.jsx'
import IconoCategoria from './IconoCategoria.jsx'
import Ilustracion, { NOMBRES_ILUSTRACION } from './Ilustracion.jsx'
import Insignia from './Insignia.jsx'

describe('identidad visual: iconos e ilustraciones propios', () => {
  it('hay un icono para cada una de las siete categorías, decorativo y con trazos', () => {
    expect(CATEGORIAS).toHaveLength(7)
    for (const { id } of CATEGORIAS) {
      const { container, unmount } = render(<IconoCategoria categoria={id} />)
      const svg = container.querySelector('svg')
      expect(svg, id).toHaveAttribute('aria-hidden', 'true')
      expect(svg.children.length, id).toBeGreaterThan(0)
      unmount()
    }
  })

  it('hay ocho ilustraciones y todas son decorativas', () => {
    expect(NOMBRES_ILUSTRACION).toEqual([
      'sinEquipos',
      'sinPrestamos',
      'sinUsuarios',
      'sinMovimientos',
      'sinResultados',
      'error',
      'sinPermiso',
      'bienvenida',
    ])
    for (const nombre of NOMBRES_ILUSTRACION) {
      const { container, unmount } = render(<Ilustracion nombre={nombre} />)
      const svg = container.querySelector('svg')
      expect(svg, nombre).toHaveAttribute('aria-hidden', 'true')
      expect(svg.querySelectorAll('path').length, nombre).toBeGreaterThan(1)
      unmount()
    }
  })

  it('la etiqueta de código muestra el código en la fuente de códigos', () => {
    render(<EtiquetaCodigo codigo="INV-0042" />)
    expect(screen.getByText('INV-0042')).toHaveClass('codigo')
  })
})

describe('Insignia: el estado siempre lleva icono, texto y color', () => {
  const ids = [...ESTADOS_EQUIPO, ...ESTADOS_PRESTAMO].map(({ id }) => id)

  it.each(ids)('%s tiene icono decorativo y el texto escrito', (id) => {
    const { container } = render(<Insignia tipo={id}>Texto del estado</Insignia>)
    expect(screen.getByText('Texto del estado')).toBeInTheDocument()
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('los cuatro estados del equipo se distinguen por icono, no solo por color', () => {
    const iconos = ESTADOS_EQUIPO.map(({ id }) => {
      const { container, unmount } = render(<Insignia tipo={id}>x</Insignia>)
      const trazo = container.querySelector('svg').innerHTML
      unmount()
      return trazo
    })
    expect(new Set(iconos).size).toBe(4)
  })
})

describe('EstadoVacio: ilustración, mensaje y siguiente acción', () => {
  it('muestra la ilustración elegida, el mensaje y la acción', () => {
    render(
      <EstadoVacio ilustracion="sinEquipos" mensaje="Aún no hay equipos. Registra el primero.">
        <a href="/equipos/nuevo">Registrar equipo</a>
      </EstadoVacio>,
    )
    expect(screen.getByTestId('estado-vacio').querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
    expect(screen.getByText('Aún no hay equipos. Registra el primero.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Registrar equipo' })).toBeInTheDocument()
  })
})

describe('iconos de interfaz: una sola familia, la de la etiqueta', () => {
  const ETIQUETA = 'M4 4h12l4 4v12H4z'

  it('todos se dibujan con la misma cuadrícula de 24, trazo de 2 y extremos redondeados, y son decorativos', () => {
    expect(NOMBRES_ICONO.length).toBeGreaterThan(20)
    for (const nombre of NOMBRES_ICONO) {
      const { container, unmount } = render(<Icono nombre={nombre} />)
      const svg = container.querySelector('svg')
      expect(svg, nombre).toHaveAttribute('viewBox', '0 0 24 24')
      expect(svg, nombre).toHaveAttribute('stroke-width', '2')
      expect(svg, nombre).toHaveAttribute('stroke-linecap', 'round')
      expect(svg, nombre).toHaveAttribute('stroke-linejoin', 'round')
      expect(svg, nombre).toHaveAttribute('aria-hidden', 'true')
      expect(svg.children.length, nombre).toBeGreaterThan(0)
      unmount()
    }
  })

  it('los iconos de sección comparten la silueta de la etiqueta (esquina cortada)', () => {
    for (const nombre of ['dashboard', 'prestamos', 'nuevoPrestamo', 'usuarios', 'ayuda']) {
      const { container, unmount } = render(<Icono nombre={nombre} />)
      expect(container.querySelector('path').getAttribute('d'), nombre).toBe(ETIQUETA)
      unmount()
    }
  })

  it('todo icono que la aplicación pide por nombre existe', () => {
    const raiz = resolve(__dirname, '../..')
    const usados = new Set()
    const recorrer = (carpeta) => {
      for (const entrada of readdirSync(carpeta, { withFileTypes: true })) {
        const ruta = join(carpeta, entrada.name)
        if (entrada.isDirectory()) recorrer(ruta)
        else if (/\.jsx?$/.test(entrada.name) && !/\.test\./.test(entrada.name)) {
          const texto = readFileSync(ruta, 'utf8')
          for (const m of texto.matchAll(/<Icono nombre="(\w+)"/g)) usados.add(m[1])
          for (const m of texto.matchAll(/icono: '(\w+)'/g)) usados.add(m[1])
        }
      }
    }
    recorrer(raiz)
    // Los que se eligen con una condición (tema, menú contraído, tipo de aviso) se declaran aquí.
    for (const n of ['sol', 'luna', 'expandir', 'contraer', 'exito', 'aviso', 'info']) usados.add(n)
    expect(usados.size).toBeGreaterThan(8)
    const sinDibujo = [...usados].filter(
      (n) =>
        !NOMBRES_ICONO.includes(n) &&
        ![
          'activo',
          'baja',
          'rechazado',
          'prestado',
          'pendiente',
          'mantenimiento',
          'inactivo',
          'disponible',
          'devuelto',
        ].includes(n),
    )
    expect(sinDibujo).toEqual([])
  })
})
