import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { RUTA_INICIAL_POR_ROL } from './constants/navegacion.js'
import { RUTAS } from './constants/rutas.js'
import { useAuth } from './context/AuthContext.jsx'
import { useTituloDelDocumento } from './hooks/useTituloDelDocumento.js'
import { NoEncontradaPage } from './pages/ErrorRutaPage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RutaProtegida from './routes/RutaProtegida.jsx'
import PantallaDeCarga from './components/ui/PantallaDeCarga.jsx'

// Todo lo protegido (el menú, las pantallas y, con los formularios, el borrador de lo escrito) se descarga solo al entrar a una
// ruta protegida: la landing y el login no cargan ese código.
const Layout = lazy(() => import('./components/Layout/Layout.jsx'))
const AyudaPage = lazy(() => import('./pages/AyudaPage.jsx'))
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'))
const DevolucionPage = lazy(() => import('./pages/DevolucionPage.jsx'))
const EquipoFormPage = lazy(() => import('./pages/EquipoFormPage.jsx'))
const EquiposPage = lazy(() => import('./pages/EquiposPage.jsx'))
const MovimientosPage = lazy(() => import('./pages/MovimientosPage.jsx'))
const PrestamoFormPage = lazy(() => import('./pages/PrestamoFormPage.jsx'))
const PrestamosPage = lazy(() => import('./pages/PrestamosPage.jsx'))
const ReportesPage = lazy(() => import('./pages/ReportesPage.jsx'))
const UsuarioFormPage = lazy(() => import('./pages/UsuarioFormPage.jsx'))
const UsuariosPage = lazy(() => import('./pages/UsuariosPage.jsx'))

/** El menú y la barra se descargan al entrar; mientras llegan se ve la pantalla de carga con la marca. */
const conLayout = (
  <Suspense fallback={<PantallaDeCarga />}>
    <Layout />
  </Suspense>
)

/** La raíz: la landing pública sin sesión; con sesión, la pantalla inicial del rol. */
function Inicio() {
  const { sesion } = useAuth()
  if (!sesion) return <LandingPage />
  return <Navigate to={RUTA_INICIAL_POR_ROL[sesion.rol] ?? '/login'} replace />
}

const PANTALLAS = {
  '/dashboard': DashboardPage,
  '/ayuda': AyudaPage,
  '/usuarios': UsuariosPage,
  '/usuarios/nuevo': UsuarioFormPage,
  '/usuarios/:id/editar': UsuarioFormPage,
  '/equipos': EquiposPage,
  '/equipos/nuevo': EquipoFormPage,
  '/equipos/:id/editar': EquipoFormPage,
  '/prestamos': PrestamosPage,
  '/prestamos/nuevo': PrestamoFormPage,
  '/prestamos/:id/devolver': DevolucionPage,
  '/reportes': ReportesPage,
  '/movimientos': MovimientosPage,
}

export default function App() {
  useTituloDelDocumento()
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route index element={<Inicio />} />
      <Route element={<RutaProtegida />}>
        <Route element={conLayout}>
          {RUTAS.map(({ ruta, roles }) => {
            const Pantalla = PANTALLAS[ruta]
            return (
              <Route key={ruta} element={<RutaProtegida roles={roles} />}>
                <Route
                  path={ruta}
                  element={
                    <Suspense fallback={<PantallaDeCarga />}>
                      <Pantalla />
                    </Suspense>
                  }
                />
              </Route>
            )
          })}
        </Route>
      </Route>
      <Route element={<RutaProtegida sinSesionA="/" />}>
        <Route element={conLayout}>
          <Route path="*" element={<NoEncontradaPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
