namespace TechAsset.Application.DTOs;

/// <summary>La persona que recibe el equipo es quien solicita (token): no se envía en el cuerpo (RN-05).</summary>
public sealed record SolicitarPrestamoDto(Guid? EquipoId, DateOnly? FechaPrestamo, DateOnly? FechaDevolucion);

/// <summary>S-31: el Responsable registra el préstamo a nombre de un colaborador; queda Activo y con él como aprobador.</summary>
public sealed record RegistrarPrestamoDirectoDto(Guid? UsuarioId, Guid? EquipoId, DateOnly? FechaPrestamo, DateOnly? FechaDevolucion);

/// <summary>Colaborador habilitado, para elegirlo al registrar un préstamo directo.</summary>
public sealed record ColaboradorDto(Guid Id, string NombreCompleto, string Correo, string Area);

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
    string? Estado, Guid? EquipoId, Guid? UsuarioId, DateOnly? Desde, DateOnly? Hasta, bool SoloActivos, int Pagina, int TamanoPagina,
    string? Texto = null, string? Orden = null, string? Direccion = null);
