import { describe, expect, it } from 'vitest'
import { migasDe, seccionActualDe } from './migas.js'

describe('migasDe: migas de pan de la barra superior', () => {
  it('una sección raíz de nivel 1 no muestra migas redundantes', () => {
    expect(migasDe('/usuarios', 'Administrador')).toEqual([])
    expect(migasDe('/dashboard', 'Colaborador')).toEqual([])
  })

  it('el formulario de registro cuelga de su listado con miga completa', () => {
    expect(migasDe('/usuarios/nuevo', 'Administrador')).toEqual([
      { texto: 'Usuarios', ruta: '/usuarios' },
      { texto: 'Registrar usuario' },
    ])
  })

  it('una dirección que no existe o sin permiso muestra su propio título', () => {
    expect(migasDe('/nada', 'Administrador')).toEqual([{ texto: 'No encontramos esa página.' }])
    expect(migasDe('/usuarios', 'Colaborador')).toEqual([{ texto: 'Sin permiso' }])
  })

  it('seccionActualDe devuelve null en las rutas raíz para mantener el foco en el h1', () => {
    expect(seccionActualDe('/dashboard', 'Administrador')).toBeNull()
    expect(seccionActualDe('/usuarios', 'Administrador')).toBeNull()
    expect(seccionActualDe('/usuarios', 'Colaborador')).toBe('Sin permiso')
    expect(seccionActualDe('/ruta-inexistente', 'Administrador')).toBe('No encontramos esa página.')
  })
})
