using TechAsset.Domain.Common;

namespace TechAsset.Application.Common;

/// <summary>
/// El orden de los listados: cada listado acepta solo una lista fija de columnas (nunca un nombre de columna escrito por
/// quien llama, que sería una puerta a consultas arbitrarias) y una dirección «asc» o «desc».
/// </summary>
public static class Orden
{
    public static readonly IReadOnlyList<string> Equipos = ["codigo", "nombre", "categoria", "marca", "estado"];
    public static readonly IReadOnlyList<string> Usuarios = ["nombre", "correo", "rol", "area", "estado"];
    public static readonly IReadOnlyList<string> Prestamos = ["fechaPrestamo", "fechaDevolucion", "equipo", "persona", "estado"];
    public static readonly IReadOnlyList<string> Movimientos = ["fecha", "actor", "entidad", "accion"];

    /// <summary>El nombre de columna con las mayúsculas de la lista, o null si no se pidió orden.</summary>
    public static string? Canonico(string? orden, IReadOnlyList<string> permitidos) =>
        permitidos.FirstOrDefault(columna => string.Equals(columna, orden?.Trim(), StringComparison.OrdinalIgnoreCase));

    public static bool EsDescendente(string? direccion) => string.Equals(direccion?.Trim(), "desc", StringComparison.OrdinalIgnoreCase);

    /// <summary>400 si piden una columna que no está en la lista o una dirección que no es asc ni desc.</summary>
    public static ResultadoOperacion<T>? Validar<T>(string? orden, string? direccion, IReadOnlyList<string> permitidos)
    {
        if (!string.IsNullOrWhiteSpace(orden) && Canonico(orden, permitidos) is null)
        {
            return ResultadoOperacion<T>.DatosInvalidos(CamposFormulario.Orden, MensajesValidacion.OrdenInvalido);
        }
        if (!string.IsNullOrWhiteSpace(direccion)
            && !string.Equals(direccion.Trim(), "asc", StringComparison.OrdinalIgnoreCase)
            && !EsDescendente(direccion))
        {
            return ResultadoOperacion<T>.DatosInvalidos(CamposFormulario.Direccion, MensajesValidacion.DireccionInvalida);
        }
        return null;
    }

    /// <summary>400 si la fecha inicial es posterior a la final.</summary>
    public static ResultadoOperacion<T>? ValidarRango<T>(DateOnly? desde, DateOnly? hasta) =>
        desde is { } inicio && hasta is { } fin && inicio > fin
            ? ResultadoOperacion<T>.DatosInvalidos(CamposFormulario.Desde, MensajesValidacion.RangoDeFechasInvalido)
            : null;
}
