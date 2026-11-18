using TechAsset.Domain.Exceptions;

namespace TechAsset.Domain.Common;

/// <summary>Validaciones de texto que repiten las entidades (la validación de formularios vive en Application).</summary>
internal static class Texto
{
    public static string Requerido(string? valor, int maximo, string mensajeVacio, string mensajeLargo)
    {
        var texto = (valor ?? string.Empty).Trim();
        if (texto.Length == 0)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Datos, mensajeVacio);
        }
        if (texto.Length > maximo)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Datos, mensajeLargo);
        }
        return texto;
    }
}
