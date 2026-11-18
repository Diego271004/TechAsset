using TechAsset.Domain.Enums;

namespace TechAsset.Application.Common;

/// <summary>Conversión entre los enumerados del dominio y los textos de la API y la base de datos.</summary>
public static class TextosDominio
{
    public static readonly IReadOnlyList<string> Roles = Enum.GetNames<RolUsuario>();
    public static readonly IReadOnlyList<string> EstadosEquipo = Enum.GetNames<EstadoEquipo>();
    public static readonly IReadOnlyList<string> EstadosPrestamo = Enum.GetNames<EstadoPrestamo>();
    public static readonly IReadOnlyList<string> Entidades = Enum.GetNames<EntidadMovimiento>();

    public static bool TryRol(string? texto, out RolUsuario rol) => TryEnum(texto, Roles, out rol);

    public static bool TryEstadoEquipo(string? texto, out EstadoEquipo estado) => TryEnum(texto, EstadosEquipo, out estado);

    public static bool TryEstadoPrestamo(string? texto, out EstadoPrestamo estado) => TryEnum(texto, EstadosPrestamo, out estado);

    public static bool TryEntidad(string? texto, out EntidadMovimiento entidad) => TryEnum(texto, Entidades, out entidad);

    // Solo se aceptan los nombres exactos (no números ni otra capitalización).
    private static bool TryEnum<T>(string? texto, IReadOnlyList<string> nombres, out T valor) where T : struct, Enum
    {
        valor = default;
        return texto is not null && nombres.Contains(texto) && Enum.TryParse(texto, out valor);
    }
}
