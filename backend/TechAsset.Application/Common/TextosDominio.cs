using TechAsset.Domain.Enums;

namespace TechAsset.Application.Common;

/// <summary>Conversión entre los enumerados del dominio y los textos de la API y la base de datos.</summary>
public static class TextosDominio
{
    public static readonly IReadOnlyList<string> Roles = Enum.GetNames<RolUsuario>();

    public static bool TryRol(string? texto, out RolUsuario rol)
    {
        rol = default;
        return texto is not null && Roles.Contains(texto) && Enum.TryParse(texto, out rol);
    }
}
