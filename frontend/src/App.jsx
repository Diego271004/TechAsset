import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout/Layout.jsx'
import { RUTA_INICIAL_POR_ROL } from './constants/navegacion.js'
import { RUTAS } from './constants/rutas.js'
import { useAuth } from './context/AuthContext.jsx'
import { useTituloDelDocumento } from './hooks/useTituloDelDocumento.js'
import AyudaPage from './pages/AyudaPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import { NoEncontradaPage } from './pages/ErrorRutaPage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import DevolucionPage from './pages/DevolucionPage.jsx'
import EquipoFormPage from './pages/EquipoFormPage.jsx'
import EquiposPage from './pages/EquiposPage.jsx'
import MovimientosPage from './pages/MovimientosPage.jsx'
import PrestamoFormPage from './pages/PrestamoFormPage.jsx'
import PrestamosPage from './pages/PrestamosPage.jsx'
import ReportesPage from './pages/ReportesPage.jsx'
import UsuarioFormPage from './pages/UsuarioFormPage.jsx'
import UsuariosPage from './pages/UsuariosPage.jsx'
import RutaProtegida from './routes/RutaProtegida.jsx'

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
        <Route element={<Layout />}>
          {RUTAS.map(({ ruta, roles }) => {
            const Pantalla = PANTALLAS[ruta]
            return (
              <Route key={ruta} element={<RutaProtegida roles={roles} />}>
                <Route path={ruta} element={<Pantalla />} />
              </Route>
            )
          })}
        </Route>
      </Route>
      <Route element={<RutaProtegida sinSesionA="/" />}>
        <Route element={<Layout />}>
          <Route path="*" element={<NoEncontradaPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
