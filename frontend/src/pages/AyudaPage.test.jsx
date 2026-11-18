import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { ESTADOS_EQUIPO, ESTADOS_PRESTAMO } from '../constants/estados.js'
import { SESIONES, renderApp } from '../test/utils.jsx'

describe('Ayuda: referencias ilustradas', () => {
  it.each(['administrador', 'responsable', 'colaborador'])(
    '%s abre la Ayuda desde el menú y ve las tres secciones',
    async (rol) => {
      await renderApp('/ayuda', SESIONES[rol])
      expect(await screen.findByRole('heading', { level: 1, name: 'Ayuda' })).toBeInTheDocument()
      expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
        'Dónde está el código patrimonial',
        'Qué significa cada estado del equipo',
        'Cómo avanza un préstamo',
      ])
    },
  )

  it('la leyenda explica los cuatro estados del equipo con su texto', async () => {
    await renderApp('/ayuda', SESIONES.colaborador)
    const seccion = (await screen.findByRole('heading', { name: /estado del equipo/ })).closest(
      'section',
    )
    for (const { texto, detalle } of ESTADOS_EQUIPO) {
      expect(within(seccion).getByText(texto)).toBeInTheDocument()
      expect(within(seccion).getByText(detalle)).toBeInTheDocument()
    }
  })

  it('el recorrido del préstamo muestra Pendiente, Activo y Devuelto y la rama de rechazo', async () => {
    await renderApp('/ayuda', SESIONES.colaborador)
    const seccion = (
      await screen.findByRole('heading', { name: 'Cómo avanza un préstamo' })
    ).closest('section')
    for (const { texto } of ESTADOS_PRESTAMO)
      expect(within(seccion).getByText(texto)).toBeInTheDocument()
    expect(within(seccion).getByText(/rechaza la solicitud/)).toBeInTheDocument()
  })

  it('la ayuda del código da un ejemplo de formato rotulado como ejemplo', async () => {
    await renderApp('/ayuda', SESIONES.administrador)
    const seccion = (await screen.findByRole('heading', { name: /código patrimonial/ })).closest(
      'section',
    )
    expect(within(seccion).getByText(/Ejemplo de formato/)).toBeInTheDocument()
    expect(within(seccion).getByText(/no puede repetirse/)).toBeInTheDocument()
  })
})
