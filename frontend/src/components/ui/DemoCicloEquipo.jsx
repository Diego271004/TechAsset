import { useState } from 'react'
import Button from './Button.jsx'
import IconoEstado from './IconoEstado.jsx'
import AlertMessage from './AlertMessage.jsx'
import { TEXTOS_MARCA } from '../../constants/marca.js'
import estilos from './DemoCicloEquipo.module.css'

const ESTADOS_DEMO = {
  disponible: {
    clave: 'disponible',
    texto: 'Disponible',
    rotulo: 'Listo para asignar',
  },
  pendiente: {
    clave: 'pendiente',
    texto: 'Pendiente de aprobación',
    rotulo: 'Solicitud enviada',
  },
  prestado: {
    clave: 'prestado',
    texto: 'Prestado',
    rotulo: 'En uso por Ana Torres',
  },
  mantenimiento: {
    clave: 'mantenimiento',
    texto: 'En mantenimiento',
    rotulo: 'Taller de TI',
  },
}

/**
 * Demo interactiva del ciclo del equipo (Fase 9 - Tarea 4).
 * Funciona solo en el navegador (sin API ni formularios).
 * Permite pedir, aprobar, devolver y probar la regla RN-02 (equipo en mantenimiento no prestable).
 */
export default function DemoCicloEquipo() {
  const [estado, setEstado] = useState(ESTADOS_DEMO.disponible)
  const [alertaRN02, setAlertaRN02] = useState(false)
  const [anuncio, setAnuncio] = useState('')

  const pedir = () => {
    if (estado.clave === 'mantenimiento') {
      setAlertaRN02(true)
      setAnuncio(TEXTOS_MARCA.demo.anuncioMantenimiento)
      return
    }
    setAlertaRN02(false)
    setEstado(ESTADOS_DEMO.pendiente)
    setAnuncio(TEXTOS_MARCA.demo.anuncioSolicitado)
  }

  const aprobar = () => {
    setAlertaRN02(false)
    setEstado(ESTADOS_DEMO.prestado)
    setAnuncio(TEXTOS_MARCA.demo.anuncioPrestado)
  }

  const devolver = () => {
    setAlertaRN02(false)
    setEstado(ESTADOS_DEMO.disponible)
    setAnuncio(TEXTOS_MARCA.demo.anuncioDevuelto)
  }

  const ponerEnMantenimiento = () => {
    setAlertaRN02(false)
    setEstado(ESTADOS_DEMO.mantenimiento)
    setAnuncio('Equipo INV-0042 cambiado a Mantenimiento preventivo.')
  }

  const restablecer = () => {
    setAlertaRN02(false)
    setEstado(ESTADOS_DEMO.disponible)
    setAnuncio(TEXTOS_MARCA.demo.anuncioDisponible)
  }

  return (
    <div className={estilos.contenedor} data-testid="demo-interactiva">
      <div className={estilos.encabezado}>
        <h3 id="t-demo" className={estilos.titulo}>
          {TEXTOS_MARCA.demo.titulo}
        </h3>
        <p className={estilos.detalle}>{TEXTOS_MARCA.demo.detalle}</p>
      </div>

      <div className={estilos.cuerpo}>
        {/* Etiqueta de inventario física simulada (sin data-estado para respetar pruebas del recorrido) */}
        <div
          className={`${estilos.etiqueta} ${estilos[estado.clave]}`}
          data-demo-estado={estado.clave}
        >
          <span className={estilos.ojal} aria-hidden="true" />
          <div className={estilos.cabeza}>
            <span className={estilos.codigo}>INV-0042</span>
            <span className={estilos.rotulo}>{estado.rotulo}</span>
          </div>
          <p className={estilos.nombreEquipo}>ThinkPad T14 Gen 3</p>
          <p className={estilos.categoriaEquipo}>Categoría: Laptops</p>
          <div className={estilos.pieEstado}>
            <IconoEstado estado={estado.texto} tamano={22} />
            <span className={estilos.estadoTexto}>{estado.texto}</span>
          </div>
        </div>

        {/* Panel de acciones */}
        <div className={estilos.controles}>
          <div className={estilos.botonesAccion}>
            <Button
              onClick={pedir}
              variante={estado.clave === 'disponible' ? 'primario' : 'secundario'}
            >
              {TEXTOS_MARCA.demo.pedir}
            </Button>
            <Button
              onClick={aprobar}
              variante={estado.clave === 'pendiente' ? 'primario' : 'secundario'}
              deshabilitado={estado.clave !== 'pendiente'}
            >
              {TEXTOS_MARCA.demo.aprobar}
            </Button>
            <Button
              onClick={devolver}
              variante={estado.clave === 'prestado' ? 'primario' : 'secundario'}
              deshabilitado={estado.clave !== 'prestado'}
            >
              {TEXTOS_MARCA.demo.devolver}
            </Button>
            <Button onClick={ponerEnMantenimiento} variante="secundario">
              {TEXTOS_MARCA.demo.mantenimiento}
            </Button>
            <Button onClick={restablecer} variante="plano">
              {TEXTOS_MARCA.demo.restablecer}
            </Button>
          </div>

          {alertaRN02 && (
            <div className={estilos.alerta} data-testid="alerta-rn02">
              <AlertMessage tipo="error">
                <strong>{TEXTOS_MARCA.demo.reglaRN02Titulo}:</strong>{' '}
                {TEXTOS_MARCA.demo.reglaRN02Mensaje}
              </AlertMessage>
            </div>
          )}

          {/* Región viva accesible para lectores de pantalla */}
          <div className="solo-lector" role="status" aria-live="polite">
            {anuncio}
          </div>
        </div>
      </div>
    </div>
  )
}
