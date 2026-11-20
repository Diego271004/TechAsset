import { esUuid } from '../utils/identificadores.js'
import { RESULTADO, llamarApi } from './llamarApi.js'
import { guardarSesion } from './sesionStorage.js'

export async function login(correo, contrasena, { signal } = {}) {
  const resultado = await llamarApi('/auth/login', {
    method: 'POST',
    body: { correo, contrasena },
    conSesion: false,
    signal,
  })

  if (resultado.tipo === RESULTADO.noAutorizado) return { tipo: 'credencialesInvalidas' }

  if (resultado.tipo === RESULTADO.exito) {
    const { token, usuarioId, nombreCompleto, rol, expiraEn } = resultado.data ?? {}
    const completa =
      esUuid(usuarioId) &&
      [token, nombreCompleto, rol, expiraEn].every((dato) => typeof dato === 'string')
    return completa
      ? { tipo: RESULTADO.exito, data: { token, usuarioId, nombreCompleto, rol, expiraEn } }
      : { tipo: RESULTADO.errorServidor }
  }

  return resultado
}

/**
 * Renueva la sesión abierta (POST /auth/renovar con el token actual). Mismo manejo de resultados que `login` y, si sale bien,
 * guarda la sesión nueva. Un 401 (token vencido, persona deshabilitada o con otro rol, o duración máxima superada) ya avisa a la
 * sesión desde el cliente HTTP, que la cierra y lleva al login con el aviso de sesión terminada.
 */
export async function renovarSesion({ signal } = {}) {
  const resultado = await llamarApi('/auth/renovar', { method: 'POST', signal })
  if (resultado.tipo !== RESULTADO.exito) return resultado

  const { token, usuarioId, nombreCompleto, rol, expiraEn } = resultado.data ?? {}
  const completa =
    esUuid(usuarioId) &&
    [token, nombreCompleto, rol, expiraEn].every((dato) => typeof dato === 'string')
  if (!completa) return { tipo: RESULTADO.errorServidor }

  const sesion = { token, usuarioId, nombreCompleto, rol, expiraEn }
  guardarSesion(sesion)
  return { tipo: RESULTADO.exito, data: sesion }
}
