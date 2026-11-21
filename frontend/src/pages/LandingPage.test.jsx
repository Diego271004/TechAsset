import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen, within } from '@testing-library/react'
import { CATEGORIAS } from '../constants/categorias.js'
import { ESTANTE, MOVIMIENTOS_DEL_ESTANTE, estanteEnElPaso } from '../constants/estanteria.js'
import { LANDING } from '../constants/landing.js'
import { MENSAJES } from '../constants/messages.js'
import { TEXTOS_MARCA } from '../constants/marca.js'
import { renderEnRuta } from '../test/utils.jsx'
import LandingPage from './LandingPage.jsx'

const mostrar = () => renderEnRuta(<LandingPage ahora={new Date('2026-06-15T12:00:00Z')} />)

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('LandingPage: contenido', () => {
  it('tiene un solo h1, el titular de la portada', () => {
    mostrar()
    const h1 = screen.getAllByRole('heading', { level: 1 })
    expect(h1).toHaveLength(1)
    expect(h1[0]).toHaveTextContent('Cada equipo tiene un camino.')
  })

  it('la historia sigue el orden portada, categorías, recorrido, el sistema por dentro, reglas y cierre', () => {
    mostrar()
    const h2 = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(h2).toEqual([
      LANDING.indice.titulo,
      LANDING.recorrido.titulo,
      LANDING.dentro.titulo,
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
    expect(document.querySelectorAll('[data-estado]')).toHaveLength(0) // la etiqueta del recorrido no se dibuja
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
    expect(etiquetas()).toHaveLength(1)
    const adorno = etiquetas()[0]
    expect(adorno.closest('[aria-hidden="true"]')).not.toBeNull()
    expect(adorno.querySelector('a, button, input, [tabindex]')).toBeNull()
    expect(adorno).toHaveAttribute('data-estado', 'disponible')

    const etapa = screen.getAllByRole('listitem').find((li) => li.dataset.etapa === '2')
    act(() => alObservar([{ isIntersecting: true, target: etapa }]))
    expect(etiquetas()[0]).toHaveAttribute('data-estado', 'prestado')
    expect(etiquetas()[0]).toHaveTextContent('Prestado')
  })

  it('en el recorrido no hay ningún elemento enfocable que la etiqueta pueda tapar', () => {
    mostrar()
    const recorrido = screen
      .getByRole('heading', { name: LANDING.recorrido.titulo })
      .closest('section')
    expect(recorrido.querySelector('a, button, input, select, textarea, [tabindex]')).toBeNull()
  })
})

const celdas = () => [...document.querySelectorAll('[data-situacion]')]

describe('LandingPage: el estante vivo de la portada', () => {
  it('es una imagen con su descripción y las doce celdas son los equipos reales del inventario de prueba', () => {
    mostrar()
    const estante = screen.getByRole('img', { name: LANDING.estante.descripcion })
    expect(estante.querySelector('a, button, input, [tabindex]')).toBeNull()
    expect(celdas()).toHaveLength(12)
    expect(celdas().map((c) => c.textContent)).toEqual(
      ESTANTE.map((e) => expect.stringContaining(e.codigo)),
    )
    expect(celdas()[1]).toHaveAttribute('data-situacion', 'vencido')
  })

  it('cada situación se dice con texto y con icono, no solo con color', () => {
    mostrar()
    for (const celda of celdas()) {
      expect(celda.querySelectorAll('svg[aria-hidden="true"]').length).toBeGreaterThanOrEqual(2)
      expect(celda.textContent).toMatch(/Disponible|Prestado|Vencido|Mantenimiento|Baja/)
    }
  })

  it('los movimientos del estante suman un paso a la vez y el último vuelve al principio', () => {
    expect(estanteEnElPaso(0).map((c) => c.situacion)).toEqual(ESTANTE.map((e) => e.situacion))
    const primero = MOVIMIENTOS_DEL_ESTANTE[0]
    expect(estanteEnElPaso(1)[primero.indice].situacion).toBe(primero.situacion)
    expect(estanteEnElPaso(1)[primero.indice].persona).toBe(primero.persona)
    const ultimo = estanteEnElPaso(MOVIMIENTOS_DEL_ESTANTE.length)
    expect(ultimo[1].situacion).toBe('disponible')
    expect(ultimo[1].persona).toBeUndefined()
  })

  it('avanza solo cada pocos segundos, resalta la celda que cambió y se puede pausar', () => {
    vi.useFakeTimers()
    mostrar()
    expect(celdas()[3]).toHaveAttribute('data-situacion', 'disponible')
    act(() => vi.advanceTimersByTime(3200))
    expect(celdas()[3]).toHaveAttribute('data-situacion', 'prestado')
    expect(celdas()[3]).toHaveAttribute('data-cambio', 'si')

    // El estado del botón lo dice su nombre accesible («Pausar movimiento» ↔ «Reanudar movimiento»), no aria-pressed.
    const pausa = screen.getByRole('button', { name: LANDING.estante.pausar })
    expect(pausa).not.toHaveAttribute('aria-pressed')
    fireEvent.click(pausa)
    const reanudar = screen.getByRole('button', { name: LANDING.estante.reanudar })
    expect(reanudar).not.toHaveAttribute('aria-pressed')
    expect(screen.queryByRole('button', { name: LANDING.estante.pausar })).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(20000))
    expect(celdas()[1]).toHaveAttribute('data-situacion', 'vencido')
  })

  it('con prefers-reduced-motion el estante no se mueve nunca y el contenido sigue completo', () => {
    vi.useFakeTimers()
    vi.stubGlobal('matchMedia', (consulta) => ({
      matches: consulta.includes('prefers-reduced-motion'),
      addEventListener() {},
      removeEventListener() {},
    }))
    mostrar()
    act(() => vi.advanceTimersByTime(20000))
    expect(celdas().map((c) => c.dataset.situacion)).toEqual(ESTANTE.map((e) => e.situacion))
    expect(screen.getByText(LANDING.estante.reposo)).toBeInTheDocument()
  })
})

describe('LandingPage: el sistema por dentro', () => {
  it('muestra inventario, reglas con su mensaje, resumen por estado e historial con los textos reales', () => {
    mostrar()
    const dentro = screen.getByRole('heading', { name: LANDING.dentro.titulo }).closest('section')
    const fichas = within(dentro).getAllByRole('heading', { level: 3 })
    expect(fichas.map((h) => h.textContent)).toEqual([
      LANDING.dentro.inventario.titulo,
      LANDING.dentro.estados.titulo,
      LANDING.dentro.reglas.titulo,
      LANDING.dentro.movimientos.titulo,
    ])
    for (const [, mensaje] of LANDING.dentro.reglas.ejemplos) {
      expect(within(dentro).getByText(mensaje)).toBeInTheDocument()
    }
    expect(within(dentro).getAllByText('Disponible').length).toBeGreaterThan(0)
  })

  it('el resumen por estado suma los treinta equipos del inventario de prueba', () => {
    const total = LANDING.dentro.estados.filas.reduce((suma, [, valor]) => suma + valor, 0)
    expect(total).toBe(30)
  })

  it('la fila del historial resaltada es la del último movimiento del estante', () => {
    vi.useFakeTimers()
    mostrar()
    act(() => vi.advanceTimersByTime(6400))
    const resaltadas = document.querySelectorAll('[data-ultimo="si"]')
    expect(resaltadas).toHaveLength(1)
    expect(resaltadas[0]).toHaveTextContent(MOVIMIENTOS_DEL_ESTANTE[1].frase)
  })
})

describe('LandingPage: el pasaporte', () => {
  it('cada etapa que ya pasó por pantalla se marca y la línea avanza con ella', () => {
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
    const etapas = screen.getAllByRole('listitem').filter((li) => li.dataset.etapa !== undefined)
    expect(etapas.map((e) => e.dataset.hecha)).toEqual(['si', 'no', 'no', 'no'])
    act(() => alObservar([{ isIntersecting: true, target: etapas[2] }]))
    expect(etapas.map((e) => e.dataset.hecha)).toEqual(['si', 'si', 'si', 'no'])
    expect(etapas[0].parentElement.style.getPropertyValue('--progreso')).toBe(String(2 / 3))
  })
})

describe('LandingPage: identidad, accesibilidad y demo interactiva (Fase 9)', () => {
  it('TODO el movimiento de la landing lo controla UN solo botón «Pausar movimiento»: no hay símbolo suelto ni otra pausa', () => {
    mostrar()

    expect(screen.getAllByRole('button', { name: /Pausar|Reanudar/ })).toHaveLength(1)
    expect(screen.queryByRole('button', { name: /de la marca/ })).not.toBeInTheDocument()
    const pausa = screen.getByRole('button', { name: LANDING.estante.pausar })
    expect(pausa).not.toHaveAttribute('aria-pressed')

    // La etiqueta animada cuelga del panel del estante (dentro de su imagen) y la misma pausa la detiene.
    const estante = screen.getByRole('img', { name: LANDING.estante.descripcion })
    const etiqueta = within(estante).getByTestId('marca-animada-contenedor')
    expect(etiqueta.className).not.toMatch(/pausado/)
    fireEvent.click(pausa)
    expect(etiqueta.className).toMatch(/pausado/)
    fireEvent.click(screen.getByRole('button', { name: LANDING.estante.reanudar }))
    expect(etiqueta.className).not.toMatch(/pausado/)
  })

  it('la etiqueta animada del estante es un adorno: oculta al lector y sin controles propios', () => {
    mostrar()
    const estante = screen.getByRole('img', { name: LANDING.estante.descripcion })
    const etiqueta = within(estante).getByTestId('marca-animada-contenedor')

    expect(etiqueta.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(etiqueta.querySelector('button, a, input')).toBeNull()
  })

  it('con prefers-reduced-motion la etiqueta del estante queda quieta aunque no se pulse la pausa', () => {
    vi.stubGlobal('matchMedia', (consulta) => ({
      matches: consulta.includes('prefers-reduced-motion'),
      addEventListener() {},
      removeEventListener() {},
    }))
    mostrar()
    const estante = screen.getByRole('img', { name: LANDING.estante.descripcion })

    expect(within(estante).getByTestId('marca-animada-contenedor').className).toMatch(/pausado/)
  })

  it('la cabecera tiene el logo, el botón «Aa» de tamaño de letra, el de tema e «Iniciar sesión» (un solo botón de letra, no tres)', () => {
    mostrar()
    const cabecera = screen.getByRole('banner')

    expect(within(cabecera).getAllByRole('img', { name: 'TechAsset' }).length).toBeGreaterThan(0) // el logo
    expect(
      within(cabecera).getByRole('button', { name: 'Tamaño de letra: Normal' }),
    ).toBeInTheDocument()
    expect(within(cabecera).getByRole('button', { name: /modo/i })).toBeInTheDocument()
    expect(within(cabecera).getByRole('link', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Tamaño de letra' })).not.toBeInTheDocument()
  })

  it('el texto de la regla RN-02 en la demo contiene la frase oficial de messages.js', () => {
    expect(TEXTOS_MARCA.demo.anuncioMantenimiento).toContain(MENSAJES.equipoEnMantenimiento)
    expect(TEXTOS_MARCA.demo.reglaRN02Mensaje).toContain(MENSAJES.equipoEnMantenimiento)
  })

  it('demo interactiva: ciclo de pedir, aprobar y devolver un equipo', async () => {
    mostrar()
    const demo = screen.getByTestId('demo-interactiva')
    expect(demo).toBeInTheDocument()

    // Estado inicial: Disponible
    expect(within(demo).getByText('Disponible')).toBeInTheDocument()

    // 1. Pedir equipo -> pasa a Pendiente
    fireEvent.click(within(demo).getByRole('button', { name: 'Pedir equipo' }))
    expect(within(demo).getByText('Pendiente de aprobación')).toBeInTheDocument()

    // 2. Aprobar préstamo -> pasa a Prestado
    fireEvent.click(within(demo).getByRole('button', { name: 'Aprobar préstamo' }))
    expect(within(demo).getByText('Prestado')).toBeInTheDocument()

    // 3. Devolver equipo -> regresa a Disponible
    fireEvent.click(within(demo).getByRole('button', { name: 'Devolver equipo' }))
    expect(within(demo).getByText('Disponible')).toBeInTheDocument()
  })

  it('demo interactiva: regla RN-02 al intentar prestar un equipo en mantenimiento', async () => {
    mostrar()
    const demo = screen.getByTestId('demo-interactiva')

    // Poner en mantenimiento
    fireEvent.click(within(demo).getByRole('button', { name: 'Probar equipo en mantenimiento' }))
    expect(within(demo).getByText('En mantenimiento')).toBeInTheDocument()
    expect(screen.queryByTestId('alerta-rn02')).toBeNull()

    // Intentar pedir equipo en mantenimiento dispara la regla RN-02
    fireEvent.click(within(demo).getByRole('button', { name: 'Pedir equipo' }))
    const alerta = screen.getByTestId('alerta-rn02')
    expect(alerta).toBeInTheDocument()
    expect(within(alerta).getByText(/Regla RN-02 aplicada/)).toBeInTheDocument()
    expect(within(alerta).getByText(new RegExp(MENSAJES.equipoEnMantenimiento))).toBeInTheDocument()

    // Restablecer limpia la alerta y regresa a Disponible
    fireEvent.click(within(demo).getByRole('button', { name: 'Restablecer etiqueta' }))
    expect(screen.queryByTestId('alerta-rn02')).toBeNull()
    expect(within(demo).getByText('Disponible')).toBeInTheDocument()
  })
})
