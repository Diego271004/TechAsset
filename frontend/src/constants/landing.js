// Texto de la landing pública. Cada frase dice qué hace el sistema; no hay cifras, clientes ni testimonios.
export const LANDING = Object.freeze({
  saltar: 'Saltar al contenido',
  iniciarSesion: 'Iniciar sesión',
  portada: {
    antes: 'Cada equipo tiene un ',
    resaltado: 'camino',
    despues: '.',
    lema: 'TechAsset registra dónde está cada laptop, monitor o proyector de Innovatech: quién lo tiene, desde cuándo y cuándo vuelve.',
  },
  equipoDeEjemplo: {
    codigo: 'INV-0042',
    nombre: 'Laptop de oficina',
    categoria: 'laptop',
    categoriaTexto: 'Laptop',
    rotulo: 'Ejemplo',
  },
  indice: {
    titulo: 'Siete categorías, un solo inventario.',
    detalle:
      'Cada equipo se registra con un código patrimonial único, su categoría, su marca y su estado.',
  },
  recorrido: {
    titulo: 'El recorrido de un equipo',
    actua: 'Actúa:',
    etapas: [
      {
        estado: 'disponible',
        texto: 'Disponible',
        actor: 'Responsable de Tecnología',
        titulo: 'Se registra y queda disponible.',
        detalle:
          'El equipo entra al inventario con su código patrimonial, su categoría y su marca. Ese código no se puede repetir.',
      },
      {
        estado: 'pendiente',
        texto: 'Solicitado',
        actor: 'Colaborador',
        titulo: 'Alguien lo pide.',
        detalle:
          'El colaborador elige un equipo disponible y la fecha en que lo devolverá. La solicitud queda pendiente hasta que Tecnología la revise.',
      },
      {
        estado: 'prestado',
        texto: 'Prestado',
        actor: 'Responsable de Tecnología',
        titulo: 'Se aprueba y sale.',
        detalle: 'Al aprobar, el equipo pasa a Prestado y nadie más puede pedirlo mientras tanto.',
        aviso: 'Un equipo en Mantenimiento o dado de Baja no se puede prestar.',
      },
      {
        estado: 'devuelto',
        texto: 'Devuelto',
        actor: 'Responsable de Tecnología',
        titulo: 'Vuelve, con observaciones.',
        detalle:
          'Al devolverlo se anota cómo regresó. El equipo vuelve a Disponible y todo el recorrido queda en el historial de movimientos.',
      },
    ],
  },
  reglas: {
    titulo: 'Las reglas viven en el sistema, no en la memoria de alguien.',
    items: [
      ['Un equipo, un préstamo activo.', 'Dos personas no pueden tener el mismo equipo a la vez.'],
      ['Mantenimiento y baja no se prestan.', 'El sistema lo rechaza con un mensaje claro.'],
      ['El código patrimonial no se repite.', 'Cada etiqueta identifica a un solo equipo.'],
      ['Toda devolución lleva observaciones.', 'Así se sabe en qué estado volvió.'],
      ['Un equipo con historial no se borra.', 'Se da de baja y su historia se conserva.'],
    ],
  },
  cierre: {
    titulo: 'El Administrador ve todo el recorrido.',
    detalle:
      'Gestiona usuarios, supervisa los préstamos y consulta cuántos equipos hay por estado y qué área los usa más.',
  },
  pie: (anio) => `Curso Construcción de Software · ${anio}`,
})
