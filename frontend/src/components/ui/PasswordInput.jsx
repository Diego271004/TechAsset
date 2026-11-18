import { useEffect, useRef, useState } from 'react'
import { TEXTOS } from '../../constants/messages.js'
import TextInput from './TextInput.jsx'
import estilos from './PasswordInput.module.css'

/**
 * Campo de contraseña: TextInput con el botón Mostrar / Ocultar dentro de la caja.
 * - El rótulo del botón cambia («Mostrar contraseña» / «Ocultar contraseña») y se alcanza con Tab.
 * - Al alternar con el puntero el foco vuelve al campo, y siempre se conserva la posición del cursor.
 * - Avisa si Bloq Mayús está activo. Permite pegar y admite gestores de contraseñas (autoComplete lo decide el formulario).
 */
export default function PasswordInput({ mostrando, onAlternar, aviso, ...resto }) {
  const cursor = useRef(null)
  const devolverFoco = useRef(false)
  const [bloqMayus, setBloqMayus] = useState(false)

  useEffect(() => {
    const campo = document.getElementById(resto.id)
    if (!cursor.current || !campo) return
    const { inicio, fin } = cursor.current
    cursor.current = null
    if (devolverFoco.current) campo.focus()
    campo.setSelectionRange(inicio, fin)
  }, [mostrando, resto.id])

  const alAlternar = (evento) => {
    const nodo = document.getElementById(resto.id)
    cursor.current = {
      inicio: nodo.selectionStart ?? nodo.value.length,
      fin: nodo.selectionEnd ?? nodo.value.length,
    }
    devolverFoco.current = evento.detail > 0 // clic de puntero; con teclado el foco se queda en el botón
    onAlternar()
  }

  const leerBloqMayus = (evento) => {
    if (typeof evento.getModifierState === 'function') {
      setBloqMayus(evento.getModifierState('CapsLock'))
    }
  }

  const rotulo = `${mostrando ? TEXTOS.ocultar : TEXTOS.mostrar} ${resto.etiqueta.toLowerCase()}`

  return (
    <TextInput
      {...resto}
      tipo={mostrando ? 'text' : 'password'}
      aviso={aviso ?? (bloqMayus ? TEXTOS.avisoBloqMayus : undefined)}
      onKeyDown={leerBloqMayus}
      onKeyUp={leerBloqMayus}
      onMouseDown={leerBloqMayus}
      onBlur={(evento) => {
        setBloqMayus(false)
        resto.onBlur?.(evento)
      }}
      accion={
        <button
          type="button"
          className={estilos.alternar}
          onClick={alAlternar}
          aria-label={rotulo}
          disabled={resto.deshabilitado || resto.soloLectura}
        >
          {mostrando ? TEXTOS.ocultar : TEXTOS.mostrar}
        </button>
      }
    />
  )
}
