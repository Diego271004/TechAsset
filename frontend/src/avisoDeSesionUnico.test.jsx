import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { RESULTADO } from './services/llamarApi.js'
import { listarUsuarios } from './services/recursosService.js'
import { SESIONES, renderApp } from './test/utils.jsx'

vi.mock('./services/recursosService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  listarUsuarios: vi.fn(),
}))

const venceEn = (segundos) => ({
  ...SESIONES.administrador,
  expiraEn: new Date(Date.now() + segundos * 1000).toISOString(),
})

beforeEach(() => {
  vi.resetAllMocks()
  listarUsuarios.mockResolvedValue({
    tipo: RESULTADO.exito,
    data: { elementos: [], total: 0, pagina: 1, tamanoPagina: 10 },
  })
})

describe('el aviso de sesión por expirar es único en toda la aplicación', () => {
  it('RutaProtegida se anida (por sesión y por rol) y aun así hay UN solo diálogo y UNA sola región de anuncio', async () => {
    await renderApp('/usuarios', venceEn(90))

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()

    // Dos diálogos serían dos trampas de foco superpuestas y el lector anunciaría «Tu sesión termina…» dos veces.
    expect(screen.getAllByRole('alertdialog')).toHaveLength(1)
    expect(document.querySelectorAll('div[aria-live="polite"].solo-lector')).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: 'Seguir conectado' })).toHaveLength(1)
  })

  it('en una ruta sin permiso para el rol (Sin permiso) el aviso sigue siendo uno', async () => {
    // El Colaborador no puede entrar a /usuarios: se muestra «Sin permiso» y el aviso sigue siendo uno.
    await renderApp('/usuarios', { ...SESIONES.colaborador, expiraEn: venceEn(90).expiraEn })

    expect(await screen.findByRole('heading', { name: 'Sin permiso' })).toBeInTheDocument()
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    expect(screen.getAllByRole('alertdialog')).toHaveLength(1)
  })
})
