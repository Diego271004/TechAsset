import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout/Layout.jsx'
import { RUTA_INICIAL_POR_ROL } from './constants/navegacion.js'
import { RUTAS } from './constants/rutas.js'
import { useAuth } from './context/AuthContext.jsx'
import { useTituloDelDocumento } from './hooks/useTituloDelDocumento.js'
import DashboardPage from './pages/DashboardPage.jsx'
import { NoEncontradaPage } from './pages/ErrorRutaPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import UsuarioFormPage from './pages/UsuarioFormPage.jsx'
import UsuariosPage from './pages/UsuariosPage.jsx'
import RutaProtegida from './routes/RutaProtegida.jsx'

function Inicio() {
  const { sesion } = useAuth()
  return (
    <Navigate to={sesion ? (RUTA_INICIAL_POR_ROL[sesion.rol] ?? '/login') : '/login'} replace />
  )
}

const PANTALLAS = {
  '/dashboard': DashboardPage,
  '/usuarios': UsuariosPage,
  '/usuarios/nuevo': UsuarioFormPage,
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
          <Route path="*" element={<NoEncontradaPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
