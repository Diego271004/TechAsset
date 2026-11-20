// Texto de la landing pública. Cada frase dice qué hace el sistema; no hay cifras, clientes ni testimonios.
export const LANDING = Object.freeze({
  saltar: 'Saltar al contenido',
  iniciarSesion: 'Iniciar sesión',
  portada: {
    antes: 'Cada equipo tiene un ',
    resaltado: 'camino',
    despues: '.',
    lema: 'TechAsset registra dónde está cada laptop, monitor o proyector de Innovatech: quién lo tiene, desde cuándo y cuándo vuelve.',
    hecho: 'Siete categorías de equipos, cuatro estados y tres roles en un solo inventario.',
  },
  estante: {
    descripcion:
      'Un estante con doce equipos del inventario de prueba. Cada hueco dice si el equipo está disponible, prestado, vencido, en mantenimiento o dado de baja, y cambia cuando alguien lo presta o lo devuelve.',
    reposo: 'Así parte el inventario de prueba.',
    pausar: 'Pausar movimiento',
    reanudar: 'Reanudar movimiento',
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
  dentro: {
    titulo: 'El sistema por dentro.',
    detalle: 'Lo que ve cada rol al entrar, con las filas del inventario de prueba del proyecto.',
    inventario: {
      titulo: 'Cada equipo, con su estado.',
      filas: [
        ['INV-0001', 'Laptop Latitude 5440', 'Disponible'],
        ['INV-0002', 'Laptop ThinkPad E14', 'Prestado'],
        ['INV-0005', 'Laptop ThinkPad L14', 'Mantenimiento'],
        ['INV-0007', 'PC OptiPlex 7010', 'Disponible'],
        ['INV-0006', 'Laptop Inspiron 15', 'Baja'],
      ],
    },
    estados: {
      titulo: 'Cuántos hay de cada estado.',
      filas: [
        ['Disponible', 18],
        ['Prestado', 6],
        ['Mantenimiento', 3],
        ['Baja', 3],
      ],
      nota: 'El Administrador y el Responsable de Tecnología ven este resumen al iniciar sesión.',
    },
    reglas: {
      titulo: 'Las reglas responden en el momento.',
      ejemplos: [
        ['RN-01', 'Ese equipo ya tiene un préstamo activo.'],
        ['RN-02', 'El equipo está en mantenimiento y no se puede prestar.'],
        ['RN-04', 'La fecha de devolución debe ser posterior a la fecha de préstamo.'],
      ],
    },
    movimientos: { titulo: 'Todo queda en el historial.' },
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
