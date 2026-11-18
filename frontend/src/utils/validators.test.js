import { describe, expect, it } from 'vitest'
import { MENSAJES } from '../constants/messages.js'
import {
  normalizarCorreo,
  tieneErrores,
  validarContrasenaInicial,
  validarContrasenaLogin,
  validarCorreo,
  validarLogin,
  validarNombres,
  validarApellidos,
  validarArea,
  validarRol,
  validarUsuario,
} from './validators.js'

describe('validarCorreo', () => {
  it.each([
    ['', MENSAJES.correoVacio],
    ['   ', MENSAJES.correoVacio],
    ['ana.torres', MENSAJES.correoFormatoInvalido],
    ['ana@torres', MENSAJES.correoFormatoInvalido],
    ['ana torres@innovatech.com.pe', MENSAJES.correoFormatoInvalido],
    ['ana@gmail.com', 'Usa tu correo institucional (termina en @innovatech.com.pe).'],
    [`${'a'.repeat(250)}@innovatech.com.pe`, MENSAJES.correoDemasiadoLargo],
  ])('"%s" → mensaje', (valor, mensaje) => expect(validarCorreo(valor)).toBe(mensaje))

  it('acepta un correo válido aunque tenga espacios y mayúsculas', () => {
    expect(validarCorreo('  Ana.Torres@innovatech.com.pe ')).toBeNull()
  })

  it('usa el mensaje de vacío que se le indique', () => {
    expect(validarCorreo('', { mensajeVacio: MENSAJES.correoUsuarioVacio })).toBe(
      MENSAJES.correoUsuarioVacio,
    )
  })

  it('normalizarCorreo recorta y pasa a minúsculas', () => {
    expect(normalizarCorreo('  Ana@innovatech.com.pe ')).toBe('ana@innovatech.com.pe')
    expect(normalizarCorreo(undefined)).toBe('')
  })
})

describe('contraseñas', () => {
  it('login: vacía, larga y válida', () => {
    expect(validarContrasenaLogin('')).toBe(MENSAJES.contrasenaVacia)
    expect(validarContrasenaLogin('a'.repeat(129))).toBe(MENSAJES.contrasenaDemasiadoLarga)
    expect(validarContrasenaLogin('a'.repeat(128))).toBeNull()
    expect(validarContrasenaLogin('Clave#123')).toBeNull()
  })

  it('login: una contraseña de solo espacios no está vacía (los espacios cuentan)', () => {
    expect(validarContrasenaLogin('   ')).toBeNull()
  })

  it('inicial: vacía y demasiado larga (límite de BCrypt)', () => {
    expect(validarContrasenaInicial('')).toBe(MENSAJES.contrasenaInicialVacia)
    expect(validarContrasenaInicial('a'.repeat(72) + '1')).toBe(
      MENSAJES.contrasenaInicialDemasiadoLarga,
    )
    expect(validarContrasenaInicial('a'.repeat(71) + '1')).toBeNull()
  })

  it.each(['Ab1', 'Abcde1f', '12345678', 'abcdefgh', '!!!!!!!!'])(
    'inicial (U2): "%s" no cumple 8 a 72 caracteres con una letra y un número',
    (valor) => expect(validarContrasenaInicial(valor)).toBe(MENSAJES.contrasenaInicialRequisitos),
  )

  it.each(['Abcdefg1', '12345678a', 'clave segura 2026', 'Prueba#2026Clave'])(
    'inicial (U2): "%s" cumple la política',
    (valor) => expect(validarContrasenaInicial(valor)).toBeNull(),
  )
})

describe('campos del usuario', () => {
  it('nombres, apellidos y área: vacío, demasiado largo y válido', () => {
    expect(validarNombres('  ')).toBe(MENSAJES.nombresVacios)
    expect(validarNombres('a'.repeat(101))).toBe(MENSAJES.nombresDemasiadoLargos)
    expect(validarNombres('Ana María')).toBeNull()
    expect(validarApellidos('')).toBe(MENSAJES.apellidosVacios)
    expect(validarApellidos('a'.repeat(101))).toBe(MENSAJES.apellidosDemasiadoLargos)
    expect(validarApellidos('Torres Quiroz')).toBeNull()
    expect(validarArea(' ')).toBe(MENSAJES.areaVacia)
    expect(validarArea('a'.repeat(101))).toBe(MENSAJES.areaDemasiadoLarga)
    expect(validarArea('Finanzas')).toBeNull()
  })

  it('rol: vacío, fuera de la lista y válido', () => {
    expect(validarRol('')).toBe(MENSAJES.rolVacio)
    expect(validarRol('Superusuario')).toBe(MENSAJES.rolInvalido)
    expect(validarRol('ResponsableTecnologia')).toBeNull()
  })
})

describe('validación de cada formulario completo', () => {
  it('login vacío da un error por campo y login válido ninguno', () => {
    const errores = validarLogin({ correo: '', contrasena: '' })
    expect(errores).toEqual({ correo: MENSAJES.correoVacio, contrasena: MENSAJES.contrasenaVacia })
    expect(tieneErrores(errores)).toBe(true)
    expect(
      tieneErrores(validarLogin({ correo: 'ana.torres@innovatech.com.pe', contrasena: 'x' })),
    ).toBe(false)
  })

  it('usuario vacío da un error en cada campo obligatorio', () => {
    const errores = validarUsuario({
      nombres: '',
      apellidos: '',
      correo: '',
      area: '',
      rol: '',
      contrasena: '',
    })
    expect(Object.values(errores).filter(Boolean)).toHaveLength(6)
  })
})
