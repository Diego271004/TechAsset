import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { LANDING } from '../constants/landing.js'
import { renderEnRuta } from '../test/utils.jsx'
import LandingPage from './LandingPage.jsx'

const mostrar = () => renderEnRuta(<LandingPage ahora={new Date('2026-06-15T12:00:00Z')} />)

describe('LandingPage: contenido', () => {
  it('tiene un solo h1, el titular de la portada', () => {
    mostrar()
    const h1 = screen.getAllByRole('heading', { level: 1 })
    expect(h1).toHaveLength(1)
    expect(h1[0]).toHaveTextContent(LANDING.portada.titulo)
  })

  it('presenta los tres bloques, los tres pasos y los tres roles, con títulos jerárquicos', () => {
    mostrar()
    const h2 = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(h2).toEqual([
      LANDING.queOfrece.titulo,
      LANDING.comoFunciona.titulo,
      LANDING.quienUsa.titulo,
    ])
    for (const bloque of LANDING.queOfrece.bloques) {
      expect(screen.getByRole('heading', { level: 3, name: bloque.titulo })).toBeInTheDocument()
    }
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(6)
    for (const rol of LANDING.quienUsa.roles) {
      expect(screen.getByText(rol.nombre)).toBeInTheDocument()
    }
  })

  it('tiene encabezado, contenido principal y pie, y el pie lleva el curso y el año', () => {
    mostrar()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      'Curso Construcción de Software · 2026',
    )
  })

  it('los dos «Iniciar sesión» (encabezado y portada) son enlaces a /login', () => {
    mostrar()
    const enlaces = screen.getAllByRole('link', { name: LANDING.iniciarSesion })
    expect(enlaces).toHaveLength(2)
    for (const enlace of enlaces) expect(enlace).toHaveAttribute('href', '/login')
  })

  it('el primer enlace es «Saltar al contenido» y apunta al contenido principal', () => {
    mostrar()
    const saltar = screen.getAllByRole('link')[0]
    expect(saltar).toHaveTextContent(LANDING.saltar)
    expect(saltar).toHaveAttribute('href', '#contenido')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'contenido')
  })

  it('no recoge datos: sin formularios ni campos', () => {
    mostrar()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(document.querySelector('form, input')).toBeNull()
  })
})
