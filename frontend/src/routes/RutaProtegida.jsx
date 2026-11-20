import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import AvisoDeSesion from '../components/ui/AvisoDeSesion.jsx'
import { SinPermisoPage } from '../pages/ErrorRutaPage.jsx'

/**
 * Sin sesión lleva al login (o a `sinSesionA`); con sesión pero con un rol que no corresponde muestra "Sin permiso".
 * Es una ayuda para el usuario: el backend es quien decide (devuelve 403).
 * Mientras hay sesión monta el aviso de sesión por expirar (WCAG 2.2.1); el aviso lleva su propio estado, así que el reloj no
 * repinta las pantallas.
 */
export default function RutaProtegida({ roles, sinSesionA = '/login' }) {
  const { sesion, salidaVoluntaria } = useAuth()
  const ubicacion = useLocation()

  if (!sesion)
    return (
      <Navigate
        to={salidaVoluntaria ? '/' : sinSesionA}
        replace
        state={{ desde: ubicacion.pathname }}
      />
    )
  const pantalla = roles && !roles.includes(sesion.rol) ? <SinPermisoPage /> : <Outlet />
  return (
    <>
      {pantalla}
      <AvisoDeSesion />
    </>
  )
}
