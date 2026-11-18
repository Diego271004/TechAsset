namespace TechAsset.Application.DTOs;

/// <summary>La persona que recibe el equipo es quien solicita (token): no se envía en el cuerpo (RN-05).</summary>
public sealed record SolicitarPrestamoDto(Guid? EquipoId, DateOnly? FechaPrestamo, DateOnly? FechaDevolucion);

public sealed record RechazarPrestamoDto(string? Motivo);

/// <summary>Si no se indica la fecha real, se usa hoy (Lima).</summary>
public sealed record DevolverPrestamoDto(DateOnly? FechaDevolucionReal, string? Observaciones);

public sealed record PrestamoDto(
    Guid Id,
    Guid EquipoId,
    string CodigoPatrimonial,
    string EquipoNombre,
    Guid UsuarioId,
    string UsuarioNombre,
    string UsuarioArea,
    DateOnly FechaPrestamo,
    DateOnly FechaDevolucion,
    DateOnly? FechaDevolucionReal,
    string Estado,
    string? Observacion,
    Guid? AprobadoPorId,
    string? AprobadoPorNombre,
    bool Vencido);

/// <summary>Para el Colaborador el servidor fuerza UsuarioId a su propio Id.</summary>
public sealed record FiltroPrestamos(
    string? Estado, Guid? EquipoId, Guid? UsuarioId, DateOnly? Desde, DateOnly? Hasta, bool SoloActivos, int Pagina, int TamanoPagina);
