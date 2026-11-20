import { Suspense, lazy } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { SinPermisoPage } from '../pages/ErrorRutaPage.jsx'

// El aviso de sesión por expirar solo se descarga cuando hay una sesión: la landing y el login no cargan ese código.
const AvisoDeSesion = lazy(() => import('../components/ui/AvisoDeSesion.jsx'))

/**
 * Sin sesión lleva al login (o a `sinSesionA`); con sesión pero con un rol que no corresponde muestra "Sin permiso".
 * Es una ayuda para el usuario: el backend es quien decide (devuelve 403).
 * Mientras hay sesión monta el aviso de sesión por expirar (WCAG 2.2.1); el aviso lleva su propio estado, así que el reloj no
 * repinta las pantallas. Esta ruta se anida (App.jsx la usa una vez por sesión y otra por rol): el aviso se monta SOLO en la que no
 * filtra por rol, la exterior; si lo montara cada una habría dos diálogos y dos regiones de anuncio superpuestos.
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
      {!roles && (
        <Suspense fallback={null}>
          <AvisoDeSesion />
        </Suspense>
      )}
    </>
  )
}
