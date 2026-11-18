import { useState } from 'react'
import { useAvisos } from '../../context/AvisosContext.jsx'
import { evaluarContrasena, generarContrasena } from '../../utils/contrasena.js'
import Button from './Button.jsx'
import IndicadorFortaleza from './IndicadorFortaleza.jsx'
import PasswordInput from './PasswordInput.jsx'
import RequisitosContrasena from './RequisitosContrasena.jsx'
import estilos from './CampoContrasena.module.css'

/**
 * Contraseña de alta: campo + requisitos visibles antes de escribir + fortaleza con texto + (opcional) generar y copiar.
 * Un único aria-live educado resume «n de 3 requisitos. Fortaleza: …»: solo se anuncia cuando el resumen cambia.
 * La contraseña no se recorta ni se registra en ningún lado.
 */
export default function CampoContrasena({ permitirGenerar = false, ...campo }) {
  const { avisar } = useAvisos()
  const [mostrando, setMostrando] = useState(false)
  const valor = campo.valor ?? ''
  const { cumplidos, total, fortaleza } = evaluarContrasena(valor)
  const deshabilitado = campo.soloLectura || campo.deshabilitado

  const poner = (nuevo) =>
    campo.onChange({ target: { name: campo.nombre, value: nuevo, type: 'text' } })

  const generar = () => {
    poner(generarContrasena())
    setMostrando(true)
    avisar('Contraseña generada. Cópiala antes de guardar el usuario.', 'info')
  }

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(valor)
      avisar('Contraseña copiada.')
    } catch {
      avisar('No se pudo copiar. Selecciona el texto y usa Ctrl+C.', 'error')
    }
  }

  return (
    <div className={estilos.bloque}>
      <PasswordInput
        {...campo}
        mostrando={mostrando}
        onAlternar={() => setMostrando((visible) => !visible)}
        autoComplete="new-password"
      />
      <RequisitosContrasena valor={valor} id={campo.id} />
      <IndicadorFortaleza valor={valor} />
      <p className="solo-lector" role="status" aria-live="polite">
        {`${cumplidos} de ${total} requisitos. Fortaleza: ${fortaleza.texto}.`}
      </p>
      {permitirGenerar && (
        <div className={estilos.acciones}>
          <Button variante="secundario" onClick={generar} deshabilitado={deshabilitado}>
            Generar contraseña segura
          </Button>
          <Button
            variante="secundario"
            onClick={copiar}
            deshabilitado={deshabilitado || valor === ''}
          >
            Copiar
          </Button>
        </div>
      )}
    </div>
  )
}
