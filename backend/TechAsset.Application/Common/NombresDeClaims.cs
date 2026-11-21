namespace TechAsset.Application.Common;

/// <summary>Nombres de los claims propios de la sesión: los comparten quien emite el token (Infrastructure) y quien lo lee (API).</summary>
public static class NombresDeClaims
{
    public const string Rol = "rol";

    /// <summary>Segundos Unix del inicio real de la sesión (el login). Lo conserva cada renovación: sin él una sesión se podría renovar para siempre.</summary>
    public const string SesionInicio = "sesion_inicio";
}
