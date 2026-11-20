import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext.jsx'
import { AvisosProvider } from '../context/AvisosContext.jsx'
import { RESULTADO } from '../services/llamarApi.js'
import { crearUsuario } from '../services/recursosService.js'
import { PREFIJO_BORRADOR } from '../services/sesionStorage.js'
import { SESIONES, UbicacionActual, iniciarSesionEnPrueba } from '../test/utils.jsx'
import { escribir, pulsar } from '../test/formularios.js'
import UsuarioFormPage from './UsuarioFormPage.jsx'

vi.mock('../services/recursosService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  crearUsuario: vi.fn(),
}))

const RUTA = '/usuarios/nuevo'
const CLAVE_DEL_BORRADOR = `${PREFIJO_BORRADOR}${RUTA}`
const CONTRASENA = 'Clave#12345'

/** Abre el formulario de usuario SIN borrar el sessionStorage, para poder «volver a entrar» y encontrar el borrador. */
function abrir() {
  iniciarSesionEnPrueba(SESIONES.administrador)
  return render(
    <MemoryRouter initialEntries={[RUTA]}>
      <AuthProvider>
        <AvisosProvider>
          <Routes>
            <Route path={RUTA} element={<UsuarioFormPage />} />
            <Route path="/usuarios" element={<p>Listado de usuarios</p>} />
          </Routes>
          <UbicacionActual />
        </AvisosProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  sessionStorage.clear()
  vi.resetAllMocks()
})

describe('Borrador del formulario de usuario', () => {
  it('guarda lo escrito pero nunca la contraseña, y lo restaura con un aviso visible al volver a entrar', async () => {
    const primera = abrir()
    await escribir('Nombres', 'Rosa')
    await escribir('Apellidos', 'Chávez')
    await escribir('Contraseña inicial', CONTRASENA)

    const enAlmacen = JSON.stringify({ ...sessionStorage })
    expect(enAlmacen).toContain('Rosa')
    expect(enAlmacen).not.toContain(CONTRASENA) // la contraseña no está en ninguna parte del almacenamiento
    primera.unmount()

    abrir()

    expect(screen.getByLabelText('Nombres')).toHaveValue('Rosa')
    expect(screen.getByLabelText('Apellidos')).toHaveValue('Chávez')
    expect(screen.getByLabelText('Contraseña inicial')).toHaveValue('')
    expect(screen.getByText('Recuperamos lo que estabas escribiendo')).toBeInTheDocument()
  })

  it('«Descartar borrador» deja el formulario como nuevo, quita el aviso y borra lo guardado', async () => {
    const primera = abrir()
    await escribir('Nombres', 'Rosa')
    primera.unmount()
    abrir()

    await pulsar('Descartar borrador')

    expect(screen.getByLabelText('Nombres')).toHaveValue('')
    expect(screen.queryByText('Recuperamos lo que estabas escribiendo')).not.toBeInTheDocument()
    expect(sessionStorage.getItem(CLAVE_DEL_BORRADOR)).toBeNull()
  })

  it('al enviar con éxito el borrador se borra', async () => {
    vi.mocked(crearUsuario).mockResolvedValue({ tipo: RESULTADO.exito, data: { id: 'x' } })
    abrir()
    await escribir('Nombres', 'Rosa')
    await escribir('Apellidos', 'Chávez')
    await escribir('Correo institucional', 'rosa.chavez@innovatech.com.pe')
    await escribir('Área', 'Ventas')
    await userEvent.selectOptions(screen.getByLabelText('Rol'), 'Colaborador')
    await escribir('Contraseña inicial', CONTRASENA)
    expect(sessionStorage.getItem(CLAVE_DEL_BORRADOR)).not.toBeNull()

    await pulsar('Registrar usuario')

    await waitFor(() => expect(screen.getByText('Listado de usuarios')).toBeInTheDocument())
    expect(sessionStorage.getItem(CLAVE_DEL_BORRADOR)).toBeNull()
  })

  it('el aviso de borrador se puede alcanzar y accionar solo con el teclado', async () => {
    const primera = abrir()
    await escribir('Nombres', 'Rosa')
    primera.unmount()
    abrir()

    const descartar = screen.getByRole('button', { name: 'Descartar borrador' })
    descartar.focus()
    await userEvent.keyboard('{Enter}')

    expect(screen.getByLabelText('Nombres')).toHaveValue('')
  })
})
