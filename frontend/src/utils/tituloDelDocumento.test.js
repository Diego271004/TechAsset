import { describe, expect, it } from 'vitest'
import { RUTAS } from '../constants/rutas.js'
import { tituloDelDocumento } from './tituloDelDocumento.js'

describe('tituloDelDocumento (la pestaña se llama como el título de la pantalla)', () => {
  it('cada pantalla de la tabla de rutas usa su propio título más el nombre del producto', () => {
    for (const pantalla of RUTAS) {
      expect(tituloDelDocumento(pantalla.ruta, pantalla.roles[0])).toBe(
        `${pantalla.titulo} · TechAsset`,
      )
    }
  })

  it('el login, «Sin permiso» y «No encontramos esa página» tienen el suyo', () => {
    expect(tituloDelDocumento('/login', undefined)).toBe('Iniciar sesión · TechAsset')
    expect(tituloDelDocumento('/usuarios', 'Colaborador')).toBe('Sin permiso · TechAsset')
    expect(tituloDelDocumento('/no-existe', 'Administrador')).toBe(
      'No encontramos esa página. · TechAsset',
    )
  })

  it('sin sesión, o en la raíz que redirige, queda solo el nombre del producto', () => {
    expect(tituloDelDocumento('/', undefined)).toBe('TechAsset')
    expect(tituloDelDocumento('/usuarios', undefined)).toBe('TechAsset')
  })
})
