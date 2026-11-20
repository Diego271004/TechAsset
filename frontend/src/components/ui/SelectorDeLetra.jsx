import { useEffect, useId, useRef, useState } from 'react'
import { TEXTOS } from '../../constants/messages.js'
import { TAMANOS_DE_LETRA, useTamanoLetra } from '../../hooks/useTamanoLetra.js'
import estilos from './SelectorDeLetra.module.css'

const OPCIONES = [
  { valor: TAMANOS_DE_LETRA.normal, texto: TEXTOS.letraNormal },
  { valor: TAMANOS_DE_LETRA.grande, texto: TEXTOS.letraGrande },
  { valor: TAMANOS_DE_LETRA.muyGrande, texto: TEXTOS.letraMuyGrande },
]

/**
 * Tamaño de letra de la aplicación en la landing y en el login: UN botón compacto «Aa» (44 px) cuyo nombre dice el valor actual
 * («Tamaño de letra: Muy grande») y que despliega un grupo de radio con «Normal», «Grande» y «Muy grande».
 *  - Al abrir, el foco entra en la opción actual; las flechas mueven el foco entre las opciones y Enter o Espacio eligen.
 *  - Escape cierra y devuelve el foco al botón; elegir una opción también cierra; un clic fuera o salir con Tab cierran sin robar el foco.
 *  - Usa useTamanoLetra: la elección se guarda y se aplica antes de pintar (index.html), igual que el grupo de tres botones del menú.
 * Dentro del sistema (menú de usuario) se sigue usando TamanoDeLetra.
 */
export default function SelectorDeLetra({ className = '' }) {
  const [tamano, elegir] = useTamanoLetra()
  const [abierto, setAbierto] = useState(false)
  const idMenu = useId()
  const contenedorRef = useRef(null)
  const botonRef = useRef(null)
  const opcionesRef = useRef([])

  const actual = OPCIONES.find((opcion) => opcion.valor === tamano) ?? OPCIONES[0]
  const nombre = `${TEXTOS.tamanoDeLetra}: ${actual.texto}`

  // Al abrir, el foco entra en la opción marcada.
  useEffect(() => {
    if (!abierto) return
    const indice = OPCIONES.findIndex((opcion) => opcion.valor === tamano)
    opcionesRef.current[indice < 0 ? 0 : indice]?.focus()
    // Solo importa el momento de abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto])

  // Un clic fuera cierra el menú.
  useEffect(() => {
    if (!abierto) return undefined
    const alHacerClic = (evento) => {
      if (!contenedorRef.current?.contains(evento.target)) setAbierto(false)
    }
    document.addEventListener('mousedown', alHacerClic)
    return () => document.removeEventListener('mousedown', alHacerClic)
  }, [abierto])

  const cerrar = (devolverFoco) => {
    setAbierto(false)
    if (devolverFoco) botonRef.current?.focus()
  }

  const moverFoco = (desde, paso) => {
    const siguiente = (desde + paso + OPCIONES.length) % OPCIONES.length
    opcionesRef.current[siguiente]?.focus()
  }

  const alPulsarTecla = (evento) => {
    if (!abierto) return
    if (evento.key === 'Escape') {
      evento.stopPropagation()
      cerrar(true)
      return
    }
    const indice = opcionesRef.current.findIndex((opcion) => opcion === document.activeElement)
    if (indice < 0) return
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowRight') {
      evento.preventDefault()
      moverFoco(indice, 1)
    } else if (evento.key === 'ArrowUp' || evento.key === 'ArrowLeft') {
      evento.preventDefault()
      moverFoco(indice, -1)
    } else if (evento.key === 'Home') {
      evento.preventDefault()
      opcionesRef.current[0]?.focus()
    } else if (evento.key === 'End') {
      evento.preventDefault()
      opcionesRef.current[OPCIONES.length - 1]?.focus()
    }
  }

  // Salir del conjunto con Tab (el foco pasa fuera) cierra el menú sin devolver el foco.
  const alPerderElFoco = (evento) => {
    if (abierto && !contenedorRef.current?.contains(evento.relatedTarget)) setAbierto(false)
  }

  return (
    <div
      ref={contenedorRef}
      className={`${estilos.contenedor} ${className}`}
      onKeyDown={alPulsarTecla}
      onBlur={alPerderElFoco}
    >
      <button
        ref={botonRef}
        type="button"
        className={estilos.boton}
        aria-label={nombre}
        title={nombre}
        aria-expanded={abierto}
        aria-controls={abierto ? idMenu : undefined}
        onClick={() => setAbierto((previo) => !previo)}
      >
        <span aria-hidden="true">Aa</span>
      </button>
      {abierto && (
        <div
          id={idMenu}
          role="radiogroup"
          aria-label={TEXTOS.tamanoDeLetra}
          className={estilos.menu}
        >
          {OPCIONES.map((opcion, indice) => (
            <button
              key={opcion.valor}
              ref={(elemento) => {
                opcionesRef.current[indice] = elemento
              }}
              type="button"
              role="radio"
              aria-checked={tamano === opcion.valor}
              tabIndex={tamano === opcion.valor ? 0 : -1}
              className={estilos.opcion}
              onClick={() => {
                elegir(opcion.valor)
                cerrar(true)
              }}
            >
              {opcion.texto}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
