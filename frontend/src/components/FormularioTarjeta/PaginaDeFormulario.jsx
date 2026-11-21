import { useState } from 'react'
import { TEXTOS } from '../../constants/messages.js'
import AvisoDeError from '../AvisoDeError/AvisoDeError.jsx'
import AvisoDeBorrador from '../ui/AvisoDeBorrador.jsx'
import EsqueletoDeLista from '../ui/EsqueletoDeLista.jsx'
import ModalConfirmacion from '../ui/ModalConfirmacion.jsx'
import FormularioTarjeta from './FormularioTarjeta.jsx'

/**
 * Una pantalla de formulario completa (registrar o editar): si hay que cargar lo que se edita (`carga`), muestra el
 * esqueleto mientras llega y el error con «Reintentar» si falla; después, la tarjeta con el formulario conectado a `form`
 * (envío sin doble clic, alerta general, cancelar), el aviso de que todos los campos son obligatorios y, si hay cambios
 * sin guardar, la confirmación antes de salir. Si el formulario recuperó un borrador (`form.borrador`), lo avisa y deja descartarlo.
 * Las pantallas solo declaran sus campos.
 */
export default function PaginaDeFormulario({
  form,
  titulo,
  textoGuardar,
  carga = null,
  mensajeSinDatos = TEXTOS.errorServidor,
  children,
}) {
  const [confirmandoSalida, setConfirmandoSalida] = useState(false)
  const salir = () => (form.modificado ? setConfirmandoSalida(true) : form.cancelar())

  if (carga && (carga.cargando || carga.error || !carga.entidad)) {
    return carga.cargando ? (
      <EsqueletoDeLista texto={TEXTOS.cargando} />
    ) : (
      <AvisoDeError mensaje={carga.error ?? mensajeSinDatos} alReintentar={carga.recargar} />
    )
  }

  return (
    <>
      {form.borrador?.restaurado && <AvisoDeBorrador alDescartar={form.borrador.descartar} />}
      <FormularioTarjeta
        titulo={titulo}
        textoGuardar={textoGuardar}
        textoSecundario={TEXTOS.volver}
        enviando={form.enviando}
        alerta={form.alerta}
        instruccion={TEXTOS.todosObligatorios}
        onSubmit={form.handleSubmit}
        onCancelar={salir}
      >
        {children}
      </FormularioTarjeta>
      <ModalConfirmacion
        abierto={confirmandoSalida}
        titulo={TEXTOS.salirSinGuardarTitulo}
        resumen={TEXTOS.salirSinGuardarResumen}
        textoConfirmar={TEXTOS.salirSinGuardar}
        textoVolver={TEXTOS.seguirEditando}
        variante="rechazo"
        onConfirmar={form.cancelar}
        onVolver={() => setConfirmandoSalida(false)}
      />
    </>
  )
}
