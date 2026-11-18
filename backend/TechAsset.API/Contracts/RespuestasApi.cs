namespace TechAsset.API.Contracts;

/// <summary>
/// Cuerpo de 401, 409 y 429: un mensaje para mostrar al usuario. En un 409 lleva además el código de la regla (por ejemplo RN-01)
/// y, si aplica, el campo del formulario al que se asocia.
/// </summary>
public sealed record MensajeResponse(string Mensaje, string? Codigo = null, string? Campo = null);
