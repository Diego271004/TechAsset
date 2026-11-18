namespace TechAsset.Application.Common;

/// <summary>Nombres de los claims propios de la sesión: los comparten quien emite el token (Infrastructure) y quien lo lee (API).</summary>
public static class NombresDeClaims
{
    public const string Rol = "rol";
}
