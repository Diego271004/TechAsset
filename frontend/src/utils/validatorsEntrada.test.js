import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MENSAJES, TEXTOS } from '../constants/messages.js'
import {
  LIMITES,
  normalizarCodigo,
  tieneErrores,
  validarCategoria,
  validarCodigoPatrimonial,
  validarDevolucion,
  validarEquipo,
  validarEquipoEdicion,
  validarFechaDevolucion,
  validarFechaPrestamo,
  validarMarca,
  validarNombreEquipo,
  validarPrestamo,
  validarPrestamoDirecto,
  validarApellidos,
  validarArea,
  validarNombres,
  validarRechazo,
  validarUsuarioEdicion,
} from './validators.js'

// 17/11/2026 a las 10:00 en Lima (UTC-5): «hoy» es el 17.
const AHORA = new Date('2026-11-17T15:00:00Z')
const ID = '2f6d8c1e-3b4a-4c5d-8e9f-0a1b2c3d4e5f'

describe('los límites del frontend son los del backend (una sola cifra en cada capa)', () => {
  const dominio = resolve(__dirname, '../../../backend/TechAsset.Domain/Entities')
  const constantes = (archivo) =>
    Object.fromEntries(
      [
        ...readFileSync(resolve(dominio, archivo), 'utf8').matchAll(
          /public const int (\w+) = (\d+);/g,
        ),
      ].map(([, nombre, valor]) => [nombre, Number(valor)]),
    )

  it('usuario, equipo y préstamo', () => {
    const usuario = constantes('Usuario.cs')
    const equipo = constantes('Equipo.cs')
    const prestamo = constantes('Prestamo.cs')
    expect(LIMITES.nombres).toBe(usuario.LongitudNombres)
    expect(LIMITES.apellidos).toBe(usuario.LongitudApellidos)
    expect(LIMITES.area).toBe(usuario.LongitudArea)
    expect(LIMITES.nombreEquipo).toBe(equipo.LongitudNombre)
    expect(LIMITES.marca).toBe(equipo.LongitudMarca)
    expect(LIMITES.observaciones).toBe(prestamo.LongitudObservacion)
    expect(LIMITES.motivo).toBe(prestamo.LongitudObservacion)
  })

  it('correo: el mismo largo en el frontend, la API y la columna de la base (VARCHAR(150) del caso)', () => {
    const leer = (ruta) => readFileSync(resolve(__dirname, '../../..', ruta), 'utf8')
    const api = leer('backend/TechAsset.Application/Validators/ReglasCorreo.cs').match(
      /LongitudMaximaCorreo = (\d+);/,
    )
    const columna = leer('database/03_crear_tablas.sql').match(/correo\s+varchar\((\d+)\)/)
    expect(LIMITES.correo).toBe(150)
    expect(Number(api[1])).toBe(LIMITES.correo)
    expect(Number(columna[1])).toBe(LIMITES.correo)
  })
})

describe('equipo', () => {
  it('código patrimonial: se normaliza a mayúsculas sin espacios en los extremos (RN-07)', () => {
    expect(normalizarCodigo('  inv-0042 ')).toBe('INV-0042')
    expect(validarCodigoPatrimonial('  inv-0042 ')).toBeNull()
  })

  it.each([
    ['', MENSAJES.codigoPatrimonialVacio],
    ['   ', MENSAJES.codigoPatrimonialVacio],
    ['INV 0042', MENSAJES.codigoPatrimonialInvalido],
    ['INV#0042', MENSAJES.codigoPatrimonialInvalido],
    ['-INV0042', MENSAJES.codigoPatrimonialInvalido],
    ['A'.repeat(51), MENSAJES.codigoPatrimonialInvalido],
  ])('código patrimonial «%s» → %s', (valor, mensaje) => {
    expect(validarCodigoPatrimonial(valor)).toBe(mensaje)
  })

  it('código patrimonial: 50 caracteres es el límite y los signos . _ / - se permiten', () => {
    expect(validarCodigoPatrimonial('A'.repeat(50))).toBeNull()
    expect(validarCodigoPatrimonial('A.B_C/9-1')).toBeNull()
  })

  it('nombre y marca: vacío, demasiado largo y válido', () => {
    expect(validarNombreEquipo(' ')).toBe(MENSAJES.equipoNombreVacio)
    expect(validarNombreEquipo('a'.repeat(101))).toBe(MENSAJES.equipoNombreDemasiadoLargo)
    expect(validarNombreEquipo('Laptop Latitude')).toBeNull()
    expect(validarMarca('')).toBe(MENSAJES.marcaVacia)
    expect(validarMarca('a'.repeat(51))).toBe(MENSAJES.marcaDemasiadoLarga)
    expect(validarMarca('Dell')).toBeNull()
  })

  it('categoría: vacía, fuera de las 7 y cada una de las 7', () => {
    expect(validarCategoria('')).toBe(MENSAJES.categoriaVacia)
    expect(validarCategoria('Cafeteras')).toBe(MENSAJES.categoriaInvalida)
    for (const categoria of [
      'Laptops',
      'PCs de escritorio',
      'Monitores',
      'Impresoras',
      'Tablets',
      'Proyectores',
      'Equipos de red',
    ])
      expect(validarCategoria(categoria)).toBeNull()
  })

  it('formulario vacío: un error por campo; al editar no se pide el código', () => {
    const vacio = validarEquipo({ codigoPatrimonial: '', nombre: '', categoria: '', marca: '' })
    expect(Object.values(vacio).filter(Boolean)).toHaveLength(4)
    expect(Object.keys(validarEquipoEdicion({ nombre: '', categoria: '', marca: '' }))).toEqual([
      'nombre',
      'categoria',
      'marca',
    ])
  })
})

describe('formato de textos (mismas reglas que FormatosDeTexto del backend)', () => {
  it.each(['12345', '!!!', 'Ana2', '-Ana'])('nombres y apellidos rechazan «%s»', (texto) => {
    expect(validarNombres(texto)).toBe(MENSAJES.nombresFormatoInvalido)
    expect(validarApellidos(texto)).toBe(MENSAJES.apellidosFormatoInvalido)
  })

  it.each(['María José', 'Ñusta', "O'Higgins", 'José-Luis', 'De la Cruz'])(
    'nombres y apellidos aceptan «%s»',
    (texto) => {
      expect(validarNombres(texto)).toBeNull()
      expect(validarApellidos(texto)).toBeNull()
    },
  )

  it('el área debe tener letras', () => {
    expect(validarArea('12345')).toBe(MENSAJES.areaFormatoInvalido)
    expect(validarArea('Recursos Humanos')).toBeNull()
  })

  it('nombre del equipo y marca deben tener letras o números', () => {
    expect(validarNombreEquipo('!!!')).toBe(MENSAJES.equipoNombreFormatoInvalido)
    expect(validarMarca('---')).toBe(MENSAJES.marcaFormatoInvalido)
    expect(validarNombreEquipo('Monitor 24" FHD')).toBeNull()
    expect(validarMarca('HP')).toBeNull()
  })
})

describe('usuario: edición', () => {
  it('no valida el correo ni la contraseña (no se tocan al editar)', () => {
    const errores = validarUsuarioEdicion({ nombres: '', apellidos: '', area: '', rol: '' })
    expect(Object.keys(errores)).toEqual(['nombres', 'apellidos', 'area', 'rol'])
    expect(tieneErrores(errores)).toBe(true)
  })
})

describe('RN-04: fechas del préstamo (mismos mensajes que el backend)', () => {
  it('fecha del préstamo: vacía, con formato inválido, pasada, hoy y futura', () => {
    expect(validarFechaPrestamo('', AHORA)).toBe(MENSAJES.fechaPrestamoVacia)
    expect(validarFechaPrestamo('31/02/2026', AHORA)).toBe(TEXTOS.fechaFormatoInvalido)
    expect(validarFechaPrestamo('16/11/2026', AHORA)).toBe(MENSAJES.fechaPrestamoPasada)
    expect(validarFechaPrestamo('17/11/2026', AHORA)).toBeNull()
    expect(validarFechaPrestamo('25/11/2026', AHORA)).toBeNull()
  })

  it('«hoy» es la fecha de Lima: a las 21:00 del 17 en Lima (02:00 UTC del 18) todavía es 17', () => {
    expect(validarFechaPrestamo('17/11/2026', new Date('2026-11-18T02:00:00Z'))).toBeNull()
    expect(validarFechaPrestamo('17/11/2026', new Date('2026-11-18T05:00:00Z'))).toBe(
      MENSAJES.fechaPrestamoPasada,
    )
  })

  it.each([
    ['17/11/2026', MENSAJES.fechaDevolucionNoPosterior], // el mismo día
    ['16/11/2026', MENSAJES.fechaDevolucionNoPosterior], // antes
    ['18/11/2026', null], // un día después: la frontera válida
    ['', MENSAJES.fechaDevolucionVacia],
    ['18-11-2026', TEXTOS.fechaFormatoInvalido],
  ])('fecha de devolución «%s» con préstamo el 17/11/2026 → %s', (devolucion, mensaje) => {
    expect(validarFechaDevolucion(devolucion, '17/11/2026')).toBe(mensaje)
  })

  it('si la fecha del préstamo es inválida, el error está allí y no en la devolución', () => {
    expect(validarFechaDevolucion('18/11/2026', 'basura')).toBeNull()
  })

  it('préstamo vacío: un error por campo; válido: ninguno', () => {
    const vacio = validarPrestamo({ equipoId: '', fechaPrestamo: '', fechaDevolucion: '' }, AHORA)
    expect(vacio).toEqual({
      equipoId: MENSAJES.equipoVacio,
      fechaPrestamo: MENSAJES.fechaPrestamoVacia,
      fechaDevolucion: MENSAJES.fechaDevolucionVacia,
    })
    expect(
      tieneErrores(
        validarPrestamo(
          { equipoId: ID, fechaPrestamo: '17/11/2026', fechaDevolucion: '20/11/2026' },
          AHORA,
        ),
      ),
    ).toBe(false)
  })

  it('préstamo directo (S-31) exige además al colaborador', () => {
    const errores = validarPrestamoDirecto(
      { usuarioId: '', equipoId: ID, fechaPrestamo: '17/11/2026', fechaDevolucion: '20/11/2026' },
      AHORA,
    )
    expect(errores.usuarioId).toBe(MENSAJES.colaboradorVacio)
    expect(errores.equipoId).toBeNull()
  })
})

describe('RN-10: devolución', () => {
  const contexto = { fechaPrestamo: '10/11/2026', ahora: AHORA }

  it.each([
    ['', MENSAJES.observacionesVacias],
    ['   ', MENSAJES.observacionesVacias],
  ])('observaciones «%s» → %s', (observaciones, mensaje) => {
    expect(
      validarDevolucion({ observaciones, fechaDevolucionReal: '17/11/2026' }, contexto)
        .observaciones,
    ).toBe(mensaje)
  })

  it('observaciones: 500 caracteres es el límite', () => {
    const con = (n) =>
      validarDevolucion(
        { observaciones: 'a'.repeat(n), fechaDevolucionReal: '17/11/2026' },
        contexto,
      ).observaciones
    expect(con(500)).toBeNull()
    expect(con(501)).toBe(MENSAJES.observacionesDemasiadoLargas)
  })

  it.each([
    ['18/11/2026', MENSAJES.fechaDevolucionRealFutura], // posterior a hoy
    ['09/11/2026', MENSAJES.fechaDevolucionRealAnterior], // anterior al préstamo
    ['10/11/2026', null], // el mismo día del préstamo se admite
    ['17/11/2026', null], // hoy
    ['', MENSAJES.fechaDevolucionVacia],
  ])('fecha real «%s» → %s', (fecha, mensaje) => {
    expect(
      validarDevolucion({ observaciones: 'Sin novedades.', fechaDevolucionReal: fecha }, contexto)
        .fechaDevolucionReal,
    ).toBe(mensaje)
  })
})

describe('rechazo', () => {
  it('el motivo es opcional y tiene un máximo', () => {
    expect(validarRechazo({ motivo: '' }).motivo).toBeNull()
    expect(validarRechazo({ motivo: 'a'.repeat(500) }).motivo).toBeNull()
    expect(validarRechazo({ motivo: 'a'.repeat(501) }).motivo).toBe(MENSAJES.motivoDemasiadoLargo)
  })
})
