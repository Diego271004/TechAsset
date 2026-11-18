using System.Text.Json.Serialization;

namespace TechAsset.API.Contracts;

/// <summary>
/// Cuerpo de 401, 409 y 429: un mensaje para mostrar al usuario. En un 409 lleva además el código de la regla (por ejemplo RN-01)
/// y, si aplica, el campo del formulario al que se asocia; si no aplican, no se serializan (el 401 sigue siendo solo «mensaje»).
/// </summary>
public sealed record MensajeResponse(
    string Mensaje,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Codigo = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Campo = null);
