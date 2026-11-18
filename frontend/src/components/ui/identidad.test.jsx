import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CATEGORIAS } from '../../constants/categorias.js'
import { ESTADOS_EQUIPO, ESTADOS_PRESTAMO } from '../../constants/estados.js'
import EstadoVacio from './EstadoVacio.jsx'
import EtiquetaCodigo from './EtiquetaCodigo.jsx'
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

  it('hay seis ilustraciones y todas son decorativas', () => {
    expect(NOMBRES_ILUSTRACION).toEqual([
      'sinEquipos',
      'sinPrestamos',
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
