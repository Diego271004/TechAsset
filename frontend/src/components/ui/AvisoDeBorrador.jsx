import { TEXTOS_SESION } from '../../constants/messages.js'
import Button from './Button.jsx'
import estilos from './AvisoDeBorrador.module.css'

/**
 * «Recuperamos lo que estabas escribiendo»: se muestra cuando un formulario recuperó un borrador (por ejemplo tras volver a iniciar
 * sesión) y deja descartarlo. Es un role="status": el lector de pantalla lo anuncia sin quitarle el foco a la persona.
 */
export default function AvisoDeBorrador({ alDescartar }) {
  return (
    <div role="status" className={estilos.aviso} data-testid="aviso-de-borrador">
      <p className={estilos.texto}>{TEXTOS_SESION.borradorRecuperado}</p>
      <Button variante="secundario" onClick={alDescartar}>
        {TEXTOS_SESION.descartarBorrador}
      </Button>
    </div>
  )
}
