import { esUuid } from '../utils/identificadores.js'
import { RESULTADO, llamarApi } from './llamarApi.js'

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
