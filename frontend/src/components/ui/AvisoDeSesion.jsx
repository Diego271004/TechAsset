import { useId, useRef, useState } from 'react'
import { TEXTOS, TEXTOS_SESION } from '../../constants/messages.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { SEGUNDOS_DEL_SEGUNDO_ANUNCIO, useAvisoDeSesion } from '../../hooks/useAvisoDeSesion.js'
import { useTrampaDeFoco } from '../../hooks/useTrampaDeFoco.js'
import Button from './Button.jsx'
import estilos from './AvisoDeSesion.module.css'

const ANUNCIOS = Object.freeze({
  dosMinutos: TEXTOS_SESION.anuncioDosMinutos,
  treintaSegundos: TEXTOS_SESION.anuncioTreintaSegundos,
})

/**
 * Aviso de que la sesión está por terminar (WCAG 2.2.1), con «Seguir conectado» (renueva) y «Cerrar sesión». Aparece 120 s antes.
 *  - alertdialog con título y descripción, foco atrapado: entra en «Seguir conectado» y, al cerrarse, vuelve a donde estaba.
 *    Escape NO lo cierra: la persona debe elegir, porque el tiempo sigue corriendo.
 *  - Lectores de pantalla: una región aria-live="polite" que dice «Tu sesión termina en 2 minutos» al aparecer y «…en 30
 *    segundos» más tarde (solo cambia dos veces). La cuenta regresiva visible se actualiza cada segundo pero va aria-hidden.
 *  - El tiempo restante es texto («1 min 45 s»); cuando quedan pocos segundos se añade una frase y un borde grueso, no solo color.
 */
export default function AvisoDeSesion() {
  const { cerrarSesion } = useAuth()
  const { visible, restante, anuncio, renovando, error, renovar } = useAvisoDeSesion()
  const [renovada, setRenovada] = useState(false)
  const idTitulo = useId()
  const idDescripcion = useId()
  const panelRef = useRef(null)
  const seguirRef = useRef(null)
  const alPulsarTecla = useTrampaDeFoco(visible, panelRef, { inicialRef: seguirRef })

  const seguirConectado = async () => {
    if (await renovar()) setRenovada(true)
  }

  // Un solo mensaje a la vez para el lector: el anuncio vigente, o la confirmación de que se renovó.
  const mensajeParaElLector = visible
    ? ANUNCIOS[anuncio]
    : renovada
      ? TEXTOS_SESION.sesionRenovada
      : ''
  const urgente = visible && restante <= SEGUNDOS_DEL_SEGUNDO_ANUNCIO

  return (
    <>
      <div aria-live="polite" aria-atomic="true" className="solo-lector">
        {mensajeParaElLector}
      </div>
      {visible && (
        <div className={estilos.fondo}>
          <div
            ref={panelRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={idTitulo}
            aria-describedby={idDescripcion}
            className={`${estilos.cuadro} ${urgente ? estilos.urgente : ''}`}
            onKeyDown={alPulsarTecla}
          >
            <h2 id={idTitulo} className={estilos.titulo}>
              {TEXTOS_SESION.avisoTitulo}
            </h2>
            <p id={idDescripcion} className={estilos.descripcion}>
              {TEXTOS_SESION.avisoDescripcion}
            </p>
            <p className={estilos.cuenta} aria-hidden="true" data-testid="cuenta-regresiva">
              {TEXTOS_SESION.tiempoRestante}: <strong>{TEXTOS_SESION.restante(restante)}</strong>
              {urgente && <span className={estilos.pocos}> {TEXTOS_SESION.pocosSegundos}</span>}
            </p>
            {error && (
              <p role="alert" className={estilos.error}>
                {error}
              </p>
            )}
            <div className={estilos.acciones}>
              <Button
                inputRef={seguirRef}
                cargando={renovando}
                textoCarga={TEXTOS_SESION.renovando}
                onClick={seguirConectado}
              >
                {TEXTOS_SESION.seguirConectado}
              </Button>
              <Button variante="secundario" onClick={cerrarSesion}>
                {TEXTOS.cerrarSesion}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
