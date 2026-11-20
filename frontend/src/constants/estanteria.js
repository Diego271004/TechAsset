// Los doce primeros equipos del inventario de prueba (database/05_datos_prueba.sql, INV-0001 a INV-0012) y las personas que
// tienen en préstamo los que salen. No es una maqueta inventada: son las mismas filas que carga el arranque único.
// `situacion` mezcla el estado del equipo con el vencimiento del préstamo: «vencido» es un préstamo activo cuya fecha
// prevista ya pasó (así están INV-0002 e INV-0008 en los datos de prueba).
export const ESTANTE = Object.freeze([
  {
    codigo: 'INV-0001',
    nombre: 'Laptop Latitude 5440',
    categoria: 'laptop',
    situacion: 'disponible',
  },
  {
    codigo: 'INV-0002',
    nombre: 'Laptop ThinkPad E14',
    categoria: 'laptop',
    situacion: 'vencido',
    persona: 'Luis Campos',
  },
  {
    codigo: 'INV-0003',
    nombre: 'Laptop EliteBook 840',
    categoria: 'laptop',
    situacion: 'prestado',
    persona: 'Rosa Flores',
  },
  {
    codigo: 'INV-0004',
    nombre: 'Laptop MacBook Air M2',
    categoria: 'laptop',
    situacion: 'disponible',
  },
  {
    codigo: 'INV-0005',
    nombre: 'Laptop ThinkPad L14',
    categoria: 'laptop',
    situacion: 'mantenimiento',
  },
  { codigo: 'INV-0006', nombre: 'Laptop Inspiron 15', categoria: 'laptop', situacion: 'baja' },
  {
    codigo: 'INV-0007',
    nombre: 'PC OptiPlex 7010',
    categoria: 'escritorio',
    situacion: 'disponible',
  },
  {
    codigo: 'INV-0008',
    nombre: 'PC ProDesk 400 G9',
    categoria: 'escritorio',
    situacion: 'vencido',
    persona: 'Pedro Ramos',
  },
  {
    codigo: 'INV-0009',
    nombre: 'PC ThinkCentre M70',
    categoria: 'escritorio',
    situacion: 'disponible',
  },
  { codigo: 'INV-0010', nombre: 'PC Veriton X2680', categoria: 'escritorio', situacion: 'baja' },
  {
    codigo: 'INV-0011',
    nombre: 'Monitor UltraSharp P2422H',
    categoria: 'monitor',
    situacion: 'disponible',
  },
  { codigo: 'INV-0012', nombre: 'Monitor E24 G5', categoria: 'monitor', situacion: 'disponible' },
])

// Lo que pasa en el estante, en orden y en bucle: cada paso cambia una celda. Son los mismos movimientos del recorrido real
// (se presta, se devuelve, sale de mantenimiento).
export const MOVIMIENTOS_DEL_ESTANTE = Object.freeze([
  {
    indice: 3,
    situacion: 'prestado',
    persona: 'Ana Torres',
    frase: 'Ana Torres se lleva INV-0004',
  },
  { indice: 1, situacion: 'disponible', persona: null, frase: 'Luis Campos devuelve INV-0002' },
  { indice: 4, situacion: 'disponible', persona: null, frase: 'INV-0005 sale de mantenimiento' },
  {
    indice: 8,
    situacion: 'prestado',
    persona: 'Elena Castillo',
    frase: 'Elena Castillo se lleva INV-0009',
  },
  { indice: 2, situacion: 'disponible', persona: null, frase: 'Rosa Flores devuelve INV-0003' },
])

export const TEXTO_DE_SITUACION = Object.freeze({
  disponible: 'Disponible',
  prestado: 'Prestado',
  vencido: 'Vencido',
  mantenimiento: 'Mantenimiento',
  baja: 'Baja',
})

// El icono del sistema que acompaña a cada situación (el color nunca va solo).
export const ICONO_DE_SITUACION = Object.freeze({
  disponible: 'disponible',
  prestado: 'prestado',
  vencido: 'pendiente',
  mantenimiento: 'mantenimiento',
  baja: 'baja',
})

/** Las doce celdas después de aplicar los primeros `paso` movimientos (paso 0 = el estado de partida). */
export function estanteEnElPaso(paso) {
  const celdas = ESTANTE.map((celda) => ({ ...celda }))
  for (const movimiento of MOVIMIENTOS_DEL_ESTANTE.slice(0, paso)) {
    const celda = celdas[movimiento.indice]
    celda.situacion = movimiento.situacion
    if (movimiento.persona) celda.persona = movimiento.persona
    else delete celda.persona
  }
  return celdas
}
