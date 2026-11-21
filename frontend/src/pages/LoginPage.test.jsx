import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MENSAJES, TEXTOS } from '../constants/messages.js'
import { RESULTADO } from '../services/llamarApi.js'
import { SESIONES, renderEnRuta } from '../test/utils.jsx'
import { login } from '../services/authService.js'
import LoginPage from './LoginPage.jsx'

vi.mock('../services/authService.js', () => ({ login: vi.fn() }))

const CORREO = 'ana.torres@innovatech.com.pe'
const CLAVE = 'Clave#123'

const mostrar = (opciones) => renderEnRuta(<LoginPage />, { ruta: '/login', ...opciones })
const campoCorreo = () => screen.getByLabelText('Correo institucional')
const campoClave = () => screen.getByLabelText('Contraseña')
const botonIngresar = () => screen.getByRole('button', { name: /Ingresar|Verificando/ })

async function llenar(correo = CORREO, clave = CLAVE) {
  if (correo) await userEvent.type(campoCorreo(), correo)
  if (clave) await userEvent.type(campoClave(), clave)
}

// Una petición que queda pendiente hasta que la prueba la resuelva (estado de carga).
function peticionPendiente() {
  let resolver
  const promesa = new Promise((resolverPromesa) => {
    resolver = resolverPromesa
  })
  login.mockImplementation((_c, _p, { signal }) => {
    signal.addEventListener('abort', () => resolver({ tipo: RESULTADO.cancelado }))
    return promesa
  })
  return resolver
}

beforeEach(() => {
  login.mockReset()
})

describe('Login: contenido', () => {
  it('muestra la marca, el lema, la empresa, la ayuda del correo y el enlace de ayuda', () => {
    mostrar()
    expect(screen.getByText('TechAsset')).toBeInTheDocument()
    expect(screen.getByText(TEXTOS.lemaLogin)).toBeInTheDocument()
    expect(screen.getByText(TEXTOS.empresa)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(campoCorreo()).toHaveAccessibleDescription('Ejemplo: nombre.apellido@innovatech.com.pe')
    expect(screen.getByText(TEXTOS.ayudaSoporte)).toBeInTheDocument()
  })

  it('el panel agrupa la marca y el lema; el nombre de la empresa va aparte, encima, como sobretítulo', () => {
    mostrar()
    const encabezado = screen.getByTestId('encabezado-panel')
    expect(encabezado).toContainElement(screen.getByText('TechAsset'))
    expect(encabezado).toContainElement(screen.getByText(TEXTOS.lemaLogin))
    expect(encabezado).not.toContainElement(screen.getByText(TEXTOS.empresa))
  })

  it('la tarjeta del formulario lleva el logo de TechAsset (único logo, con su texto alternativo) sobre el título', () => {
    mostrar()
    const logo = screen.getByRole('img', { name: 'TechAsset' })
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(screen.getByTestId('encabezado-panel')).not.toContainElement(logo)
    expect(screen.getByRole('main')).toContainElement(logo)
    expect(
      logo.compareDocumentPosition(screen.getByRole('heading', { name: 'Iniciar sesión' })) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(logo.tagName.toLowerCase()).toBe('svg')
  })

  it('el panel izquierdo incluye la marca animada con botón visible de pausa con nombre accesible sin aria-pressed', async () => {
    mostrar()
    const botonPausa = screen.getByRole('button', { name: 'Pausar animación de la marca' })
    expect(botonPausa).toBeInTheDocument()
    expect(botonPausa).not.toHaveAttribute('aria-pressed')

    await userEvent.click(botonPausa)
    expect(botonPausa).not.toHaveAttribute('aria-pressed')
    expect(
      screen.getByRole('button', { name: 'Reanudar animación de la marca' }),
    ).toBeInTheDocument()
  })

  it('el login expone el botón «Aa» de tamaño de letra y el interruptor de tema, en el flujo y ANTES de la tarjeta', () => {
    mostrar()
    const letra = screen.getByRole('button', { name: 'Tamaño de letra: Normal' })
    const tema = screen.getByRole('button', { name: /modo/i })
    const titulo = screen.getByRole('heading', { name: 'Iniciar sesión' })

    expect(screen.queryByRole('group', { name: 'Tamaño de letra' })).not.toBeInTheDocument()
    for (const control of [letra, tema]) {
      expect(
        control.compareDocumentPosition(titulo) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    }
    // Los dos controles comparten una fila propia (no están dentro de la tarjeta del formulario).
    expect(letra.parentElement.parentElement).toBe(tema.parentElement)
    expect(screen.getByRole('main')).toContainElement(letra)
  })

  it('al escribir un correo con formato válido se activa la reacción sutil en la marca', async () => {
    mostrar()
    expect(screen.queryByTestId('onda-reaccion')).toBeNull()
    await userEvent.type(campoCorreo(), CORREO)
    expect(screen.getByTestId('onda-reaccion')).toBeInTheDocument()
  })

  it('no tiene notificaciones ni enlaces que no estén en el diseño', () => {
    mostrar()
    expect(
      screen.queryByText(/notificaciones|tiempo real|términos|privacidad/i),
    ).not.toBeInTheDocument()
  })
})

describe('Login: campo correo (vacío, inválido, válido)', () => {
  it('vacío: al salir del campo muestra "Ingresa tu correo institucional."', async () => {
    mostrar()
    await userEvent.click(campoCorreo())
    await userEvent.tab()
    expect(screen.getByText(MENSAJES.correoVacio)).toBeInTheDocument()
    expect(campoCorreo()).toHaveAttribute('aria-invalid', 'true')
  })

  it('inválido: formato y dominio', async () => {
    mostrar()
    await userEvent.type(campoCorreo(), 'ana.torres')
    await userEvent.tab()
    expect(screen.getByText(MENSAJES.correoFormatoInvalido)).toBeInTheDocument()

    await userEvent.clear(campoCorreo())
    await userEvent.type(campoCorreo(), 'ana@gmail.com')
    await userEvent.tab()
    expect(
      screen.getByText('Usa tu correo institucional (termina en @innovatech.com.pe).'),
    ).toBeInTheDocument()
  })

  it('válido: no muestra error', async () => {
    mostrar()
    await userEvent.type(campoCorreo(), CORREO)
    await userEvent.tab()
    expect(campoCorreo()).not.toHaveAttribute('aria-invalid')
  })

  it('el error visible desaparece apenas se corrige, sin esperar a salir del campo', async () => {
    mostrar()
    await userEvent.click(campoCorreo())
    await userEvent.tab()
    await userEvent.click(campoCorreo())
    await userEvent.type(campoCorreo(), CORREO)
    expect(screen.queryByText(MENSAJES.correoVacio)).not.toBeInTheDocument()
  })

  it('un error nuevo no aparece con la primera tecla (solo al salir o enviar)', async () => {
    mostrar()
    await userEvent.type(campoCorreo(), 'a')
    expect(screen.queryByText(MENSAJES.correoFormatoInvalido)).not.toBeInTheDocument()
  })
})

describe('Login: campo contraseña (vacío, inválido, válido) y mostrar/ocultar', () => {
  it('vacío: al salir muestra "Ingresa tu contraseña."', async () => {
    mostrar()
    await userEvent.click(campoClave())
    await userEvent.tab()
    expect(screen.getByText(MENSAJES.contrasenaVacia)).toBeInTheDocument()
  })

  it('inválido: más de 128 caracteres', async () => {
    mostrar()
    await userEvent.click(campoClave())
    await userEvent.paste('a'.repeat(129))
    await userEvent.tab()
    expect(screen.getByText(MENSAJES.contrasenaDemasiadoLarga)).toBeInTheDocument()
  })

  it('válida: no muestra error', async () => {
    mostrar()
    await userEvent.type(campoClave(), CLAVE)
    await userEvent.tab()
    expect(campoClave()).not.toHaveAttribute('aria-invalid')
  })

  it('Mostrar / Ocultar cambia el tipo del campo y el texto del botón', async () => {
    mostrar()
    expect(campoClave()).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(campoClave()).toHaveAttribute('type', 'text')
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }))
    expect(campoClave()).toHaveAttribute('type', 'password')
  })
})

describe('Login: aviso de Bloq Mayús', () => {
  it('aparece con Bloq Mayús activo al escribir y desaparece al salir del campo', async () => {
    mostrar()
    await userEvent.click(campoClave())
    fireEvent.keyDown(campoClave(), { key: 'a', modifierCapsLock: true })
    expect(screen.getByText(TEXTOS.avisoBloqMayus)).toBeInTheDocument()
    await userEvent.tab()
    expect(screen.queryByText(TEXTOS.avisoBloqMayus)).not.toBeInTheDocument()
  })

  it('desaparece cuando se desactiva Bloq Mayús', async () => {
    mostrar()
    await userEvent.click(campoClave())
    fireEvent.keyDown(campoClave(), { key: 'a', modifierCapsLock: true })
    fireEvent.keyUp(campoClave(), { key: 'CapsLock', modifierCapsLock: false })
    expect(screen.queryByText(TEXTOS.avisoBloqMayus)).not.toBeInTheDocument()
  })

  it('avisa también si se entra al campo con un clic y el bloqueo ya está activo', () => {
    mostrar()
    fireEvent.mouseDown(campoClave(), { modifierCapsLock: true })
    expect(screen.getByText(TEXTOS.avisoBloqMayus)).toBeInTheDocument()
  })

  it('sin Bloq Mayús no muestra el aviso', async () => {
    mostrar()
    await userEvent.type(campoClave(), 'a')
    expect(screen.queryByText(TEXTOS.avisoBloqMayus)).not.toBeInTheDocument()
  })
})

describe('Login: validar al salir del campo sin perder clics', () => {
  it('al salir de la contraseña hacia otro campo muestra el error junto al campo', async () => {
    mostrar()
    await userEvent.click(campoClave())
    await userEvent.tab({ shift: true })
    expect(screen.getByText(MENSAJES.contrasenaVacia)).toBeInTheDocument()
  })

  it('al pasar del campo a un botón ajeno (Ingresar) no valida aún: el error no debe mover el botón antes del clic', async () => {
    mostrar()
    campoClave().focus()
    fireEvent.blur(campoClave(), { relatedTarget: botonIngresar() })
    expect(screen.queryByText(MENSAJES.contrasenaVacia)).not.toBeInTheDocument()
    await userEvent.click(botonIngresar())
    expect(screen.getByText(MENSAJES.contrasenaVacia)).toBeInTheDocument() // enviar valida todo
  })

  it('al pasar al botón Mostrar del propio campo sí valida', async () => {
    mostrar()
    await userEvent.click(campoClave())
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toHaveFocus()
    expect(screen.getByText(MENSAJES.contrasenaVacia)).toBeInTheDocument()
  })
})

describe('Login: ayuda de recuperación', () => {
  it('la ayuda de Soporte TI está siempre visible y no inventa correo ni teléfono', () => {
    mostrar()
    const ayuda = screen.getByText(TEXTOS.ayudaSoporte)
    expect(ayuda).toBeVisible()
    expect(ayuda.textContent).not.toMatch(/@|anexo|d{6,}/)
    expect(screen.getByText(TEXTOS.olvidasteContrasena)).toBeInTheDocument()
  })
})

describe('Login: botón Ingresar (habilitado, carga) y envío', () => {
  it('con errores no envía, muestra los dos mensajes y enfoca el primer campo con error', async () => {
    mostrar()
    await userEvent.click(botonIngresar())
    expect(login).not.toHaveBeenCalled()
    expect(screen.getByText(MENSAJES.correoVacio)).toBeInTheDocument()
    expect(screen.getByText(MENSAJES.contrasenaVacia)).toBeInTheDocument()
    expect(campoCorreo()).toHaveFocus()
  })

  it('solo la contraseña vacía: enfoca la contraseña', async () => {
    mostrar()
    await llenar(CORREO, '')
    await userEvent.click(botonIngresar())
    expect(campoClave()).toHaveFocus()
  })

  it('envía el correo normalizado y la contraseña tal cual', async () => {
    login.mockResolvedValue({ tipo: RESULTADO.exito, data: { ...SESIONES.colaborador } })
    mostrar()
    await llenar('  Ana.Torres@innovatech.com.pe ', ' Clave#123 ')
    await userEvent.click(botonIngresar())
    expect(login).toHaveBeenCalledWith(
      CORREO,
      ' Clave#123 ',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
  })

  it('carga: el botón dice "Verificando credenciales…", los campos quedan de solo lectura y aparece Cancelar', async () => {
    peticionPendiente()
    mostrar()
    await llenar()
    await userEvent.click(botonIngresar())
    const boton = screen.getByRole('button', { name: TEXTOS.verificandoCredenciales })
    expect(boton).toHaveAttribute('aria-busy', 'true')
    expect(campoCorreo()).toHaveAttribute('readonly')
    expect(campoClave()).toHaveAttribute('readonly')
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument()
  })

  it('no permite un doble envío mientras carga', async () => {
    peticionPendiente()
    mostrar()
    await llenar()
    await userEvent.click(botonIngresar())
    await userEvent.click(screen.getByRole('button', { name: TEXTOS.verificandoCredenciales }))
    await userEvent.type(campoClave(), '{Enter}')
    expect(login).toHaveBeenCalledTimes(1)
  })

  it('Cancelar aborta la petición, vuelve al formulario con los datos y sin mensaje de error', async () => {
    peticionPendiente()
    mostrar()
    await llenar()
    await userEvent.click(botonIngresar())
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Ingresar' })).toBeInTheDocument(),
    )
    expect(campoCorreo()).toHaveValue(CORREO)
    expect(campoCorreo()).not.toHaveAttribute('readonly')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument()
  })
})

describe('Login: mensajes de éxito y de error', () => {
  it('éxito: guarda la sesión en sessionStorage y va a la pantalla inicial del rol', async () => {
    login.mockResolvedValue({ tipo: RESULTADO.exito, data: { ...SESIONES.colaborador } })
    mostrar()
    await llenar()
    await userEvent.click(botonIngresar())
    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent('/dashboard'))
    expect(JSON.parse(sessionStorage.getItem('techasset.sesion')).token).toBe(
      SESIONES.colaborador.token,
    )
    expect(localStorage.length).toBe(0)
  })

  it.each([
    ['Administrador', '/dashboard'],
    ['ResponsableTecnologia', '/dashboard'],
  ])('el rol %s va a %s', async (rol, ruta) => {
    login.mockResolvedValue({ tipo: RESULTADO.exito, data: { ...SESIONES.administrador, rol } })
    mostrar()
    await llenar()
    await userEvent.click(botonIngresar())
    await waitFor(() => expect(screen.getByTestId('ubicacion')).toHaveTextContent(ruta))
  })

  it('credenciales inválidas: mensaje genérico, conserva el correo, limpia la contraseña y la enfoca', async () => {
    login.mockResolvedValue({ tipo: 'credencialesInvalidas' })
    mostrar()
    await llenar()
    await userEvent.click(botonIngresar())
    expect(await screen.findByRole('alert')).toHaveTextContent(MENSAJES.credencialesInvalidas)
    expect(campoCorreo()).toHaveValue(CORREO)
    expect(campoClave()).toHaveValue('')
    expect(campoClave()).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Ingresar' })).not.toHaveAttribute('aria-busy')
  })

  it('errores del servidor por campo (400) se muestran bajo su campo y enfocan el primero', async () => {
    login.mockResolvedValue({
      tipo: RESULTADO.datosInvalidos,
      errores: { correo: 'Mensaje del servidor para el correo.' },
    })
    mostrar()
    await llenar()
    await userEvent.click(botonIngresar())
    expect(await screen.findByText('Mensaje del servidor para el correo.')).toBeInTheDocument()
    expect(campoCorreo()).toHaveFocus()
  })

  it.each([
    [RESULTADO.demasiadosIntentos, MENSAJES.demasiadosIntentos],
    [RESULTADO.errorServidor, MENSAJES.errorServidor],
    [RESULTADO.errorConexion, MENSAJES.errorConexion],
  ])('%s: muestra su mensaje, libera el formulario y conserva los datos', async (tipo, mensaje) => {
    login.mockResolvedValue({ tipo })
    mostrar()
    await llenar()
    await userEvent.click(botonIngresar())
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje)
    expect(campoCorreo()).toHaveValue(CORREO)
    expect(campoClave()).toHaveValue(CLAVE)
    expect(campoCorreo()).not.toHaveAttribute('readonly')
    expect(screen.getByRole('button', { name: 'Ingresar' })).toBeInTheDocument()
  })

  it('un nuevo intento limpia el mensaje de error anterior', async () => {
    login.mockResolvedValueOnce({ tipo: RESULTADO.errorServidor })
    login.mockImplementationOnce(() => new Promise(() => {}))
    mostrar()
    await llenar()
    await userEvent.click(botonIngresar())
    await screen.findByRole('alert')
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('Login: solo con teclado', () => {
  it('el orden de Tab es «Aa», tema, correo, contraseña, Mostrar e Ingresar; Enter envía', async () => {
    login.mockResolvedValue({ tipo: 'credencialesInvalidas' })
    mostrar()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Tamaño de letra: Normal' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: /modo/i })).toHaveFocus()
    await userEvent.tab()
    expect(campoCorreo()).toHaveFocus()
    await userEvent.keyboard(CORREO)
    await userEvent.tab()
    expect(campoClave()).toHaveFocus()
    await userEvent.keyboard(CLAVE)
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Ingresar' })).toHaveFocus()

    await userEvent.tab({ shift: true })
    await userEvent.tab({ shift: true })
    expect(campoClave()).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(login).toHaveBeenCalledTimes(1)
  })

  it('el foco se ve: los controles reciben foco con Tab (la regla :focus-visible de 3 px está en global.css)', async () => {
    mostrar()
    await userEvent.tab() // «Aa»
    await userEvent.tab() // tema
    await userEvent.tab()
    expect(document.activeElement).toBe(campoCorreo())
  })
})

describe('Login: sesión', () => {
  it('quien ya tiene sesión va directo a su pantalla inicial', () => {
    mostrar({ sesionInicial: SESIONES.administrador })
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/dashboard')
  })
})
