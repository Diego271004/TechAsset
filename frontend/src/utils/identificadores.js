const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Los Id de la API son UUID (texto). Una sesión guardada con un Id numérico (esquema anterior) se descarta. */
export const esUuid = (valor) => typeof valor === 'string' && UUID.test(valor)
