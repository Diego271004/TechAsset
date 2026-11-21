import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext.jsx'
import { PREFIJO_BORRADOR } from '../services/sesionStorage.js'
import { SESIONES, iniciarSesionEnPrueba } from '../test/utils.jsx'
import { useBorrador } from './useBorrador.js'

const CLAVE_DEL_BORRADOR = `${PREFIJO_BORRADOR}/usuarios/nuevo`
const BASE = { nombre: '', area: '', contrasena: '' }

/** Un formulario de juguete con dos campos de texto, una contraseña y el botón de descartar. */
function Formulario({ inicial = BASE, listo = true }) {
  const [valores, setValores] = useState(inicial)
  const borrador = useBorrador({ valores, aplicar: setValores, listo })
  const cambiar = (campo) => (evento) =>
    setValores((previos) => ({ ...previos, [campo]: evento.target.value }))
  return (
    <form>
      <input aria-label="Nombre" value={valores.nombre} onChange={cambiar('nombre')} />
      <input aria-label="Área" value={valores.area} onChange={cambiar('area')} />
      <input aria-label="Contraseña" value={valores.contrasena} onChange={cambiar('contrasena')} />
      {borrador.restaurado && <p>Borrador recuperado</p>}
      <button type="button" onClick={borrador.descartar}>
        Descartar
      </button>
    </form>
  )
}

/** Monta el formulario sin borrar el sessionStorage (para poder «volver a entrar» y encontrar el borrador). */
const montar = (props, sesion = SESIONES.administrador) => {
  iniciarSesionEnPrueba(sesion)
  return render(
    <MemoryRouter initialEntries={['/usuarios/nuevo']}>
      <AuthProvider>
        <Formulario {...props} />
      </AuthProvider>
    </MemoryRouter>,
  )
}

const guardado = () => JSON.parse(sessionStorage.getItem(CLAVE_DEL_BORRADOR))

beforeEach(() => sessionStorage.clear())

describe('useBorrador: guardar', () => {
  it('guarda lo escrito en «techasset.borrador.<ruta>», atado a la persona, y NUNCA la contraseña', async () => {
    montar()

    await userEvent.type(screen.getByLabelText('Nombre'), 'Rosa')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'Secreta#12345')

    expect(guardado().valores).toEqual({ nombre: 'Rosa', area: '' })
    expect(guardado().usuarioId).toBe(SESIONES.administrador.usuarioId)
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('Secreta#12345')
  })

  it('un formulario sin cambios no deja borrador, y si todo vuelve a quedar como al principio, lo borra', async () => {
    montar()
    expect(sessionStorage.getItem(CLAVE_DEL_BORRADOR)).toBeNull()

    await userEvent.type(screen.getByLabelText('Nombre'), 'R')
    expect(sessionStorage.getItem(CLAVE_DEL_BORRADOR)).not.toBeNull()
    await userEvent.clear(screen.getByLabelText('Nombre'))

    expect(sessionStorage.getItem(CLAVE_DEL_BORRADOR)).toBeNull()
  })

  it('un campo cuyo nombre es de un secreto no se guarda aunque el formulario no lo haya excluido', async () => {
    function ConToken() {
      const [valores, setValores] = useState({ nota: '', tokenDeAcceso: '', claveSecreta: '' })
      useBorrador({ valores, aplicar: setValores })
      return (
        <>
          <input
            aria-label="Nota"
            value={valores.nota}
            onChange={(e) => setValores((v) => ({ ...v, nota: e.target.value }))}
          />
          <input
            aria-label="Token"
            value={valores.tokenDeAcceso}
            onChange={(e) => setValores((v) => ({ ...v, tokenDeAcceso: e.target.value }))}
          />
        </>
      )
    }
    iniciarSesionEnPrueba(SESIONES.administrador)
    render(
      <MemoryRouter initialEntries={['/usuarios/nuevo']}>
        <AuthProvider>
          <ConToken />
        </AuthProvider>
      </MemoryRouter>,
    )

    await userEvent.type(screen.getByLabelText('Nota'), 'hola')
    await userEvent.type(screen.getByLabelText('Token'), 'abc.def.ghi')

    expect(guardado().valores).toEqual({ nota: 'hola' })
  })
})

describe('useBorrador: restaurar', () => {
  it('al volver a abrir el formulario recupera lo escrito, lo avisa y deja la contraseña vacía', async () => {
    const primera = montar()
    await userEvent.type(screen.getByLabelText('Nombre'), 'Rosa')
    await userEvent.type(screen.getByLabelText('Área'), 'Ventas')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'Secreta#12345')
    primera.unmount() // la sesión expiró y se perdió la pantalla

    montar() // al volver a entrar

    expect(screen.getByLabelText('Nombre')).toHaveValue('Rosa')
    expect(screen.getByLabelText('Área')).toHaveValue('Ventas')
    expect(screen.getByLabelText('Contraseña')).toHaveValue('')
    expect(screen.getByText('Borrador recuperado')).toBeInTheDocument()
  })

  it('el borrador es de quien lo escribió: otra persona no lo recupera y se borra', async () => {
    const primera = montar()
    await userEvent.type(screen.getByLabelText('Nombre'), 'Rosa')
    primera.unmount()

    montar({}, SESIONES.colaborador)

    expect(screen.getByLabelText('Nombre')).toHaveValue('')
    expect(screen.queryByText('Borrador recuperado')).not.toBeInTheDocument()
    expect(sessionStorage.getItem(CLAVE_DEL_BORRADOR)).toBeNull()
  })

  it('«Descartar» vuelve a los valores de base, borra el borrador y quita el aviso', async () => {
    const primera = montar()
    await userEvent.type(screen.getByLabelText('Nombre'), 'Rosa')
    primera.unmount()
    montar()

    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))

    expect(screen.getByLabelText('Nombre')).toHaveValue('')
    expect(screen.queryByText('Borrador recuperado')).not.toBeInTheDocument()
    expect(sessionStorage.getItem(CLAVE_DEL_BORRADOR)).toBeNull()
  })

  it('un borrador dañado se ignora sin romper el formulario', () => {
    iniciarSesionEnPrueba(SESIONES.administrador)
    sessionStorage.setItem(CLAVE_DEL_BORRADOR, '{esto no es json')

    montar()

    expect(screen.getByLabelText('Nombre')).toHaveValue('')
  })

  it('un borrador con campos que el formulario ya no tiene solo recupera los que sí existen', async () => {
    iniciarSesionEnPrueba(SESIONES.administrador)
    sessionStorage.setItem(
      CLAVE_DEL_BORRADOR,
      JSON.stringify({
        usuarioId: SESIONES.administrador.usuarioId,
        valores: { nombre: 'Rosa', campoViejo: 'x' },
      }),
    )

    montar()

    expect(screen.getByLabelText('Nombre')).toHaveValue('Rosa')
  })
})

describe('useBorrador: esperar a que el formulario esté listo (al editar)', () => {
  it('no guarda ni restaura mientras no está listo; al estarlo toma como base lo que llegó', async () => {
    const { rerender } = montar({ inicial: BASE, listo: false })
    await userEvent.type(screen.getByLabelText('Nombre'), 'Zzz')
    expect(sessionStorage.getItem(CLAVE_DEL_BORRADOR)).toBeNull() // aún cargando: nada se guarda

    rerender(
      <MemoryRouter initialEntries={['/usuarios/nuevo']}>
        <AuthProvider>
          <Formulario inicial={BASE} listo />
        </AuthProvider>
      </MemoryRouter>,
    )
    await userEvent.type(screen.getByLabelText('Área'), 'Ventas')

    expect(guardado().valores.area).toBe('Ventas')
  })
})
