namespace TechAsset.Domain.Enums;

public enum EstadoEquipo
{
    Disponible,
    Prestado,
    Mantenimiento,
    Baja
}

public enum EstadoPrestamo
{
    Pendiente,
    Activo,
    Devuelto,
    Rechazado
}

public enum EntidadMovimiento
{
    Usuario,
    Equipo,
    Prestamo
}
