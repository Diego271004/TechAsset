namespace TechAsset.API.Middleware;

/// <summary>
/// Cabeceras de seguridad de todas las respuestas de la API (que solo devuelve JSON): sin adivinar el tipo de contenido,
/// sin incrustarse en marcos, sin referrer y sin guardar respuestas con datos de personas en cachés compartidas. La CSP
/// «default-src 'none'» es la más estricta posible porque la API no sirve páginas; Swagger (solo en Development) queda fuera.
/// HSTS no se agrega aquí: solo tiene sentido sobre HTTPS y lo decide el servidor que termina el TLS.
/// </summary>
public sealed class CabecerasDeSeguridadMiddleware
{
    private readonly RequestDelegate _siguiente;

    public CabecerasDeSeguridadMiddleware(RequestDelegate siguiente) => _siguiente = siguiente;

    public Task InvokeAsync(HttpContext contexto)
    {
        if (!contexto.Request.Path.StartsWithSegments("/swagger"))
        {
            contexto.Response.OnStarting(() =>
            {
                var cabeceras = contexto.Response.Headers;
                cabeceras["X-Content-Type-Options"] = "nosniff";
                cabeceras["X-Frame-Options"] = "DENY";
                cabeceras["Referrer-Policy"] = "no-referrer";
                cabeceras["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'";
                cabeceras["Cache-Control"] = "no-store";
                return Task.CompletedTask;
            });
        }
        return _siguiente(contexto);
    }
}
