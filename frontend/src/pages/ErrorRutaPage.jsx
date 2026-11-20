import { Link } from 'react-router-dom'
import EstadoVacio from '../components/ui/EstadoVacio.jsx'
import Marca from '../components/ui/Marca.jsx'
import { MENSAJES, TEXTOS } from '../constants/messages.js'
import { RUTA_INICIAL_POR_ROL } from '../constants/navegacion.js'
import { useAuth } from '../context/AuthContext.jsx'
import estilos from './ErrorRutaPage.module.css'

function PaginaDeError({ titulo, texto, ilustracion }) {
  const { sesion } = useAuth()
  const inicio = sesion ? (RUTA_INICIAL_POR_ROL[sesion.rol] ?? '/dashboard') : '/login'
  return (
    <div className={estilos.pagina}>
      <Marca tamano={48} decorativa className={estilos.marca} />
      <h1 className={estilos.titulo}>{titulo}</h1>
      <EstadoVacio mensaje={texto} ilustracion={ilustracion}>
        <Link to={inicio} className={estilos.volver}>
          {TEXTOS.volverAlInicio}
        </Link>
      </EstadoVacio>
    </div>
  )
}

export const SinPermisoPage = () => (
  <PaginaDeError
    titulo={TEXTOS.sinPermisoTitulo}
    texto={MENSAJES.sinPermiso}
    ilustracion="sinPermiso"
  />
)

export const NoEncontradaPage = () => (
  <PaginaDeError
    titulo={TEXTOS.paginaNoEncontrada}
    texto={TEXTOS.paginaNoEncontradaDetalle}
    ilustracion="error"
  />
)
