import { MENSAJES } from './messages.js'

// Textos y constantes de identidad de marca de TechAsset (Fase 9).
// Todos los textos nuevos de marca van aquí, sin modificar constants/messages.js.
const CONSEJO_RN02 = 'Elige otro equipo, o pide a Tecnología que lo regrese a Disponible.'
const MENSAJE_COMPLETO_RN02 = `${MENSAJES.equipoEnMantenimiento} ${CONSEJO_RN02}`

export const TEXTOS_MARCA = Object.freeze({
  nombre: 'TechAsset',
  lema: 'Por Innovatech Solutions',
  ariaLabel: 'TechAsset',
  pausarAnimacion: 'Pausar animación de la marca',
  reanudarAnimacion: 'Reanudar animación de la marca',
  estadoPausado: 'Animación de la marca pausada',
  estadoAnimando: 'Animación de la marca en reproducción',
  escaneando: 'Accediendo a TechAsset…',
  impresionEncabezado: 'Sistema de Gestión de Activos TI · Innovatech Solutions',
  demo: {
    titulo: 'Simulador del ciclo del equipo',
    detalle:
      'Prueba en vivo cómo viaja una etiqueta de inventario entre estados y cómo el sistema hace cumplir las reglas.',
    pedir: 'Pedir equipo',
    aprobar: 'Aprobar préstamo',
    devolver: 'Devolver equipo',
    mantenimiento: 'Probar equipo en mantenimiento',
    restablecer: 'Restablecer etiqueta',
    anuncioDisponible: 'Equipo INV-0042 disponible para préstamo.',
    anuncioSolicitado: 'Equipo INV-0042 solicitado. Estado: Pendiente de aprobación.',
    anuncioPrestado: 'Préstamo de INV-0042 aprobado. Estado: Prestado.',
    anuncioDevuelto: 'Equipo INV-0042 devuelto con observaciones. Estado: Disponible.',
    anuncioMantenimiento: `Regla RN-02: ${MENSAJE_COMPLETO_RN02}`,
    reglaRN02Titulo: 'Regla RN-02 aplicada',
    reglaRN02Mensaje: MENSAJE_COMPLETO_RN02,
  },
})
