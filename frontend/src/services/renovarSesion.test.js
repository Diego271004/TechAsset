import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registrarSesionExpirada } from './apiClient.js'
import { renovarSesion } from './authService.js'
import { RESULTADO } from './llamarApi.js'
import {
  PREFIJO_BORRADOR,
  SESION_STORAGE_KEY,
  borrarBorrador,
  borrarBorradores,
  guardarBorrador,
  guardarSesion,
  leerBorrador,
  sinCamposSensibles,
} from './sesionStorage.js'

const respuesta = (status, cuerpo) =>
  new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), { status })

const ID = '11111111-1111-4111-8111-111111111111'
const OTRO_ID = '22222222-2222-4222-8222-222222222222'
const ACTUAL = {
  token: 'token-actual',
  usuarioId: ID,
  nombreCompleto: 'Carla Rojas',
  rol: 'Administrador',
  expiraEn: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
}
const RENOVADA = {
  token: 'token-renovado',
  usuarioId: ID,
  nombreCompleto: 'Carla Rojas',
  rol: 'Administrador',
  expiraEn: new Date(Date.now() + 65 * 60 * 1000).toISOString(),
}

beforeEach(() => {
  sessionStorage.clear()
  guardarSesion(ACTUAL)
})

afterEach(() => {
  vi.unstubAllGlobals()
  registrarSesionExpirada(null)
})

describe('authService.renovarSesion', () => {
  it('pide POST /auth/renovar con el token actual y sin cuerpo; guarda y devuelve la sesión nueva', async () => {
    const fetchSimulado = vi.fn().mockResolvedValue(respuesta(200, RENOVADA))
    vi.stubGlobal('fetch', fetchSimulado)

    const resultado = await renovarSesion()

    const [url, opciones] = fetchSimulado.mock.calls[0]
    expect(url).toBe('/api/auth/renovar')
    expect(opciones.method).toBe('POST')
    expect(opciones.headers.Authorization).toBe('Bearer token-actual')
    expect(opciones.body).toBeUndefined()
    expect(resultado).toEqual({ tipo: RESULTADO.exito, data: RENOVADA })
    expect(JSON.parse(sessionStorage.getItem(SESION_STORAGE_KEY)).token).toBe('token-renovado')
  })

  it('una respuesta incompleta no se acepta ni se guarda: la sesión actual queda como estaba', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta(200, { token: 'solo-el-token' })))

    expect(await renovarSesion()).toEqual({ tipo: RESULTADO.errorServidor })
    expect(JSON.parse(sessionStorage.getItem(SESION_STORAGE_KEY)).token).toBe('token-actual')
  })

  it('un 401 devuelve noAutorizado, avisa a la sesión (que se cierra y va al login) y no guarda nada nuevo', async () => {
    const alExpirar = vi.fn()
    registrarSesionExpirada(alExpirar)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta(401, { mensaje: 'x' })))

    expect(await renovarSesion()).toEqual({ tipo: RESULTADO.noAutorizado })
    expect(alExpirar).toHaveBeenCalledTimes(1)
  })

  it('un 429 se traduce a demasiadosIntentos y una red caída a errorConexion', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta(429, { mensaje: 'x' })))
    expect((await renovarSesion()).tipo).toBe(RESULTADO.demasiadosIntentos)

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('sin red')))
    expect((await renovarSesion()).tipo).toBe(RESULTADO.errorConexion)
  })
})

describe('sesionStorage: borradores', () => {
  it('solo quita los campos con nombre de secreto', () => {
    expect(
      sinCamposSensibles({
        nombres: 'Rosa',
        contrasena: 'x',
        contrasenaInicial: 'x',
        password: 'x',
        claveSecreta: 'x',
        token: 'x',
        apiSecret: 'x',
        observaciones: 'ok',
      }),
    ).toEqual({ nombres: 'Rosa', observaciones: 'ok' })
  })

  it('guarda con la clave techasset.borrador.<ruta>, ligado a la persona y sin contraseñas', () => {
    guardarBorrador('/equipos/nuevo', ID, { nombre: 'Laptop', contrasena: 'secreta' })

    const guardado = JSON.parse(sessionStorage.getItem(`${PREFIJO_BORRADOR}/equipos/nuevo`))
    expect(guardado.usuarioId).toBe(ID)
    expect(guardado.valores).toEqual({ nombre: 'Laptop' })
    expect(sessionStorage.getItem(`${PREFIJO_BORRADOR}/equipos/nuevo`)).not.toContain('secreta')
  })

  it('lee el borrador de su dueño; el de otra persona no se entrega y se borra', () => {
    guardarBorrador('/equipos/nuevo', ID, { nombre: 'Laptop' })

    expect(leerBorrador('/equipos/nuevo', OTRO_ID)).toBeNull()
    expect(sessionStorage.getItem(`${PREFIJO_BORRADOR}/equipos/nuevo`)).toBeNull()
    guardarBorrador('/equipos/nuevo', ID, { nombre: 'Laptop' })
    expect(leerBorrador('/equipos/nuevo', ID)).toEqual({ nombre: 'Laptop' })
  })

  it('si en el almacén alguien dejó una contraseña, al leer tampoco se entrega', () => {
    sessionStorage.setItem(
      `${PREFIJO_BORRADOR}/usuarios/nuevo`,
      JSON.stringify({ usuarioId: ID, valores: { nombres: 'Rosa', contrasena: 'oculta' } }),
    )

    expect(leerBorrador('/usuarios/nuevo', ID)).toEqual({ nombres: 'Rosa' })
  })

  it('borrarBorrador quita uno; borrarBorradores quita todos y no toca la sesión ni otras claves', () => {
    guardarBorrador('/a', ID, { x: '1' })
    guardarBorrador('/b', ID, { y: '2' })
    sessionStorage.setItem('otra.clave', 'queda')

    borrarBorrador('/a')
    expect(sessionStorage.getItem(`${PREFIJO_BORRADOR}/a`)).toBeNull()
    expect(sessionStorage.getItem(`${PREFIJO_BORRADOR}/b`)).not.toBeNull()

    borrarBorradores()
    expect(sessionStorage.getItem(`${PREFIJO_BORRADOR}/b`)).toBeNull()
    expect(sessionStorage.getItem('otra.clave')).toBe('queda')
    expect(sessionStorage.getItem(SESION_STORAGE_KEY)).not.toBeNull()
  })

  it('con el almacenamiento bloqueado no lanza', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })

    expect(() => guardarBorrador('/a', ID, { x: '1' })).not.toThrow()
    vi.restoreAllMocks()
  })
})
