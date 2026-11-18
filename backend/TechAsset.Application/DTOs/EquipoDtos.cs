namespace TechAsset.Application.DTOs;

/// <summary>El equipo nace Disponible (S-03).</summary>
public sealed record CrearEquipoDto(string? CodigoPatrimonial, string? Nombre, string? Categoria, string? Marca);

public sealed record ActualizarEquipoDto(string? Nombre, string? Categoria, string? Marca);

public sealed record CambiarEstadoEquipoDto(string? Estado);

public sealed record EquipoDto(Guid Id, string CodigoPatrimonial, string Nombre, string Categoria, string Marca, string Estado);

public sealed record FiltroEquipos(
    string? Texto, string? Estado, string? Categoria, int Pagina, int TamanoPagina,
    string? Marca = null, string? Orden = null, string? Direccion = null);
