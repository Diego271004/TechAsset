import { useRef } from 'react'
import { NavLink } from 'react-router-dom'
import { TEXTOS } from '../../constants/messages.js'
import { useTrampaDeFoco } from '../../hooks/useTrampaDeFoco.js'
import logo from '../../assets/logo-techasset.svg'
import Button from '../ui/Button.jsx'
import { Icono } from '../ui/Icono.jsx'
import estilos from './Layout.module.css'

const esRutaDeAdministracion = (ruta) => ruta === '/usuarios' || ruta === '/movimientos'

function Opcion({ opcion, colapsado, alCerrar }) {
  return (
    <NavLink
      to={opcion.ruta}
      end={opcion.exacta}
      aria-label={colapsado ? opcion.texto : undefined}
      title={colapsado ? opcion.texto : undefined}
      className={({ isActive }) => `${estilos.opcion} ${isActive ? estilos.activa : ''}`}
      onClick={alCerrar}
    >
      <Icono nombre={opcion.icono} tamano={20} className={estilos.iconoOpcion} />
      <span className={estilos.textoOpcion}>{opcion.texto}</span>
    </NavLink>
  )
}

function GrupoDeOpciones({ id, titulo, opciones, colapsado, alCerrar }) {
  if (opciones.length === 0) return null
  return (
    <div className={estilos.grupoNav} role="group" aria-labelledby={id}>
      <span id={id} className={estilos.etiquetaGrupo}>
        {titulo}
      </span>
      <ul className={estilos.listaOpciones} role="list">
        {opciones.map((opcion) => (
          <li key={opcion.ruta} role="listitem">
            <Opcion opcion={opcion} colapsado={colapsado} alCerrar={alCerrar} />
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * El menú lateral marino. En escritorio puede contraerse a solo iconos; en móvil es un panel que se desliza desde la
 * izquierda con el foco atrapado (Esc o «Cerrar menú» lo cierran y el foco vuelve a la hamburguesa).
 */
export default function MenuLateral({ opciones, colapsado, alternarColapso, abierto, alCerrar }) {
  const panelRef = useRef(null)
  const alPulsarTecla = useTrampaDeFoco(abierto, panelRef, { alEscape: alCerrar })

  return (
    <aside
      id="panel-menu"
      ref={panelRef}
      className={estilos.menu}
      data-colapsado={colapsado}
      data-abierto={abierto}
      onKeyDown={abierto ? alPulsarTecla : undefined}
    >
      <div className={estilos.cabecera}>
        <div className={estilos.identidad}>
          <span className={estilos.logo}>
            <img src={logo} width="40" height="40" alt="" />
          </span>
          <span className={estilos.marca}>{TEXTOS.nombreProducto}</span>
        </div>
        <div className={estilos.cerrarPanel}>
          <Button variante="sobreOscuroIcono" aria-label={TEXTOS.menuCerrar} onClick={alCerrar}>
            <Icono nombre="equis" tamano={20} />
          </Button>
        </div>
      </div>
      <nav id="menu-principal" aria-label="Principal" className={estilos.navegacion}>
        <GrupoDeOpciones
          id="grupo-principal-titulo"
          titulo="Principal"
          opciones={opciones.filter((o) => !esRutaDeAdministracion(o.ruta))}
          colapsado={colapsado}
          alCerrar={alCerrar}
        />
        <GrupoDeOpciones
          id="grupo-admin-titulo"
          titulo="Administración"
          opciones={opciones.filter((o) => esRutaDeAdministracion(o.ruta))}
          colapsado={colapsado}
          alCerrar={alCerrar}
        />
      </nav>
      <div className={estilos.pieMenu}>
        <Button
          variante="sobreOscuroIcono"
          aria-label={colapsado ? TEXTOS.menuExpandir : TEXTOS.menuContraer}
          title={colapsado ? TEXTOS.menuExpandir : TEXTOS.menuContraer}
          aria-expanded={!colapsado}
          aria-controls="menu-principal"
          onClick={alternarColapso}
        >
          <Icono nombre={colapsado ? 'expandir' : 'contraer'} tamano={20} />
        </Button>
      </div>
    </aside>
  )
}
