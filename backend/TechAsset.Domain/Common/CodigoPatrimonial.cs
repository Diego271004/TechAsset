using System.Text.RegularExpressions;

namespace TechAsset.Domain.Common;

/// <summary>
/// Única fuente de la normalización y del formato del código patrimonial (RN-07, S-15): mayúsculas, sin espacios en los
/// extremos, hasta 50 caracteres. Coincide con las restricciones de la base (ck_equipos_codigo_normalizado y ck_equipos_codigo_patron).
/// </summary>
public static class CodigoPatrimonial
{
    public const int LongitudMaxima = 50;

    private static readonly Regex Formato = new(
        @"^[A-Z0-9][A-Z0-9._/-]*$", RegexOptions.CultureInvariant, TimeSpan.FromMilliseconds(100));

    public static string Normalizar(string? codigo) => (codigo ?? string.Empty).Trim().ToUpperInvariant();

    public static bool EsValido(string? codigoNormalizado) =>
        !string.IsNullOrEmpty(codigoNormalizado)
        && codigoNormalizado.Length <= LongitudMaxima
        && Formato.IsMatch(codigoNormalizado);
}
