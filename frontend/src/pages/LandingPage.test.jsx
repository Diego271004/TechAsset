import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, screen, within } from '@testing-library/react'
import { CATEGORIAS } from '../constants/categorias.js'
import { LANDING } from '../constants/landing.js'
import { renderEnRuta } from '../test/utils.jsx'
import LandingPage from './LandingPage.jsx'

const mostrar = () => renderEnRuta(<LandingPage ahora={new Date('2026-06-15T12:00:00Z')} />)

afterEach(() => vi.unstubAllGlobals())

describe('LandingPage: contenido', () => {
  it('tiene un solo h1, el titular de la portada', () => {
    mostrar()
    const h1 = screen.getAllByRole('heading', { level: 1 })
    expect(h1).toHaveLength(1)
    expect(h1[0]).toHaveTextContent('Cada equipo tiene un camino.')
  })

  it('la historia sigue el orden portada, categorías, recorrido, reglas y cierre', () => {
    mostrar()
    const h2 = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(h2).toEqual([
      LANDING.indice.titulo,
      LANDING.recorrido.titulo,
      LANDING.reglas.titulo,
      LANDING.cierre.titulo,
    ])
  })

  it('el índice muestra las siete categorías en orden, con una ilustración decorativa cada una', () => {
    mostrar()
    const indice = screen.getByRole('heading', { name: LANDING.indice.titulo }).closest('section')
    const filas = within(indice).getAllByRole('listitem')
    expect(filas.map((f) => within(f).getByRole('heading', { level: 3 }).textContent)).toEqual(
      CATEGORIAS.map((c) => c.nombre),
    )
    for (const fila of filas)
      expect(fila.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('las cuatro etapas del recorrido se leen completas, con su actor, sin depender de la animación', () => {
    mostrar()
    for (const etapa of LANDING.recorrido.etapas) {
      expect(screen.getByRole('heading', { level: 3, name: etapa.titulo })).toBeInTheDocument()
      expect(screen.getByText(etapa.detalle)).toBeInTheDocument()
    }
    expect(screen.getByText(LANDING.recorrido.etapas[2].aviso)).toBeInTheDocument()
  })

  it('tiene encabezado, contenido principal y pie, y el pie lleva el curso y el año', () => {
    mostrar()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      'Curso Construcción de Software · 2026',
    )
  })

  it('los tres «Iniciar sesión» (encabezado, portada y cierre) son enlaces a /login', () => {
    mostrar()
    const enlaces = screen.getAllByRole('link', { name: LANDING.iniciarSesion })
    expect(enlaces).toHaveLength(3)
    for (const enlace of enlaces) expect(enlace).toHaveAttribute('href', '/login')
  })

  it('el primer enlace es «Saltar al contenido» y apunta al contenido principal', () => {
    mostrar()
    const saltar = screen.getAllByRole('link')[0]
    expect(saltar).toHaveTextContent(LANDING.saltar)
    expect(saltar).toHaveAttribute('href', '#contenido')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'contenido')
  })

  it('no recoge datos y no promete nada inventado: sin formularios, cifras ni testimonios', () => {
    mostrar()
    expect(document.querySelector('form, input, textarea')).toBeNull()
    expect(screen.getByRole('main').textContent).not.toMatch(/\d+\s?(%|\+|clientes|usuarios)/i)
  })

  it('el texto de la landing no usa rayas largas ni palabras vacías', () => {
    mostrar()
    const texto = document.body.textContent
    expect(texto).not.toContain('—')
    expect(texto).not.toMatch(/revolucionari|potente|todo en uno|seamless/i)
  })
})

describe('LandingPage: la etiqueta que cambia de estado es solo un adorno', () => {
  it('sin IntersectionObserver no se dibuja la etiqueta del recorrido y el texto sigue completo', () => {
    mostrar()
    expect(document.querySelectorAll('[data-estado]')).toHaveLength(1) // solo la del hero
  })

  it('con IntersectionObserver la etiqueta sigue a la etapa visible, sin foco y oculta al lector', () => {
    let alObservar
    class Observador {
      constructor(devolucion) {
        alObservar = devolucion
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', Observador)
    mostrar()
    const etiquetas = () => [...document.querySelectorAll('[data-estado]')]
    expect(etiquetas()).toHaveLength(2)
    const adorno = etiquetas()[1]
    expect(adorno.closest('[aria-hidden="true"]')).not.toBeNull()
    expect(adorno.querySelector('a, button, input, [tabindex]')).toBeNull()
    expect(adorno).toHaveAttribute('data-estado', 'disponible')

    const etapa = screen.getAllByRole('listitem').find((li) => li.dataset.etapa === '2')
    act(() => alObservar([{ isIntersecting: true, target: etapa }]))
    expect(etiquetas()[1]).toHaveAttribute('data-estado', 'prestado')
    expect(etiquetas()[1]).toHaveTextContent('Prestado')
  })

  it('en el recorrido no hay ningún elemento enfocable que la etiqueta pueda tapar', () => {
    mostrar()
    const recorrido = screen
      .getByRole('heading', { name: LANDING.recorrido.titulo })
      .closest('section')
    expect(recorrido.querySelector('a, button, input, select, textarea, [tabindex]')).toBeNull()
  })
})
