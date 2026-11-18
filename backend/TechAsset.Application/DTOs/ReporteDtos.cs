namespace TechAsset.Application.DTOs;

/// <summary>Los 6 indicadores del caso. «Total de préstamos» y el área de mayor uso cuentan solo Activo y Devuelto (S-20).</summary>
public sealed record DashboardDto(
    int TotalEquipos,
    int EquiposDisponibles,
    int EquiposPrestados,
    int EquiposEnMantenimiento,
    int TotalPrestamos,
    string? AreaMayorUso,
    int PrestamosAreaMayorUso);

public sealed record EquiposPorEstadoDto(string Estado, int Total);

public sealed record EquipoMasUtilizadoDto(Guid EquipoId, string CodigoPatrimonial, string Nombre, string Categoria, int TotalPrestamos);

public sealed record PrestamosPorAreaDto(string Area, int TotalPrestamos);

public sealed record MovimientoDto(
    Guid Id,
    DateTimeOffset FechaHora,
    Guid ActorId,
    string ActorNombre,
    string Entidad,
    Guid EntidadId,
    string Accion,
    string? EstadoAnterior,
    string? EstadoNuevo,
    string? Detalle);

public sealed record FiltroMovimientos(
    string? Entidad, Guid? ActorId, DateOnly? Desde, DateOnly? Hasta, int Pagina, int TamanoPagina,
    string? Orden = null, string? Direccion = null, string? Texto = null);
