using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using TechAsset.Application.Common;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Entities;
using TechAsset.Infrastructure.Tests.Bd;

namespace TechAsset.API.Tests;

public class SeguridadTests
{
    private sealed class RepositorioQueFalla : IUsuarioRepository
    {
        public Task<Usuario?> ObtenerPorCorreoAsync(string correo, CancellationToken cancellationToken) =>
            throw new InvalidOperationException("detalle interno: Host=servidor Password=secreto");

        public Task<Usuario?> ObtenerPorIdAsync(Guid id, CancellationToken cancellationToken) =>
            throw new InvalidOperationException("detalle interno");

        public Task<int> ContarAdministradoresHabilitadosAsync(CancellationToken cancellationToken) =>
            throw new InvalidOperationException("detalle interno");

        public void Agregar(Usuario usuario) => throw new InvalidOperationException("detalle interno");
    }

    [Fact]
    public async Task Una_excepcion_no_controlada_devuelve_500_ProblemDetails_sin_detalles_internos()
    {
        using var api = new ApiFactory(new RepositorioQueFalla());

        var respuesta = await api.CrearCliente().PostAsJsonAsync("/api/auth/login",
            new { correo = "carla.rojas@innovatech.com.pe", contrasena = "Clave#123" });

        Assert.Equal(HttpStatusCode.InternalServerError, respuesta.StatusCode);
        Assert.Equal("application/problem+json", respuesta.Content.Headers.ContentType?.MediaType);
        var texto = await respuesta.Content.ReadAsStringAsync();
        Assert.DoesNotContain("servidor", texto);
        Assert.DoesNotContain("secreto", texto);
        Assert.DoesNotContain("InvalidOperationException", texto);
        Assert.Equal(500, JsonDocument.Parse(texto).RootElement.GetProperty("status").GetInt32());
    }

    [Theory]
    [InlineData("POST", "/api/auth/login")]
    [InlineData("PATCH", "/api/equipos/00000000-0000-0000-0000-000000000001/estado")]
    [InlineData("PUT", "/api/usuarios/00000000-0000-0000-0000-000000000001")]
    public async Task CORS_permite_solo_el_origen_del_frontend(string metodo, string ruta)
    {
        using var api = new ApiFactory();
        var cliente = api.CrearCliente();

        async Task<HttpResponseMessage> Preflight(string origen)
        {
            var peticion = new HttpRequestMessage(HttpMethod.Options, ruta);
            peticion.Headers.Add("Origin", origen);
            peticion.Headers.Add("Access-Control-Request-Method", metodo);
            peticion.Headers.Add("Access-Control-Request-Headers", "content-type,authorization");
            return await cliente.SendAsync(peticion);
        }

        var permitido = await Preflight(ApiFactory.OrigenPermitido);
        var ajeno = await Preflight("http://sitio-ajeno.example");

        Assert.Equal(ApiFactory.OrigenPermitido, permitido.Headers.GetValues("Access-Control-Allow-Origin").Single());
        Assert.False(ajeno.Headers.Contains("Access-Control-Allow-Origin"));
    }

    [Theory]
    [InlineData("/api/salud")]
    [InlineData("/api/equipos")] // 401: también las respuestas de error llevan las cabeceras
    [InlineData("/api/no-existe")] // 404
    public async Task Todas_las_respuestas_llevan_las_cabeceras_de_seguridad(string ruta)
    {
        using var api = new ApiFactory();

        var respuesta = await api.CrearCliente().GetAsync(ruta);

        Assert.Equal("nosniff", respuesta.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", respuesta.Headers.GetValues("X-Frame-Options").Single());
        Assert.Equal("no-referrer", respuesta.Headers.GetValues("Referrer-Policy").Single());
        Assert.Equal("default-src 'none'; frame-ancestors 'none'", respuesta.Headers.GetValues("Content-Security-Policy").Single());
        Assert.Equal("no-store", respuesta.Headers.GetValues("Cache-Control").Single());
    }

    [Fact]
    public async Task CORS_no_permite_el_metodo_DELETE()
    {
        using var api = new ApiFactory();
        var peticion = new HttpRequestMessage(HttpMethod.Options, "/api/equipos/00000000-0000-0000-0000-000000000001");
        peticion.Headers.Add("Origin", ApiFactory.OrigenPermitido);
        peticion.Headers.Add("Access-Control-Request-Method", "DELETE");

        var respuesta = await api.CrearCliente().SendAsync(peticion);

        Assert.False(respuesta.Headers.TryGetValues("Access-Control-Allow-Methods", out var metodos) && metodos.Any(m => m.Contains("DELETE")));
    }

    [Fact]
    public async Task Swagger_no_se_expone_fuera_de_Development()
    {
        using var api = new ApiFactory();

        var respuesta = await api.CrearCliente().GetAsync("/swagger/v1/swagger.json");

        Assert.Equal(HttpStatusCode.NotFound, respuesta.StatusCode);
    }

    [Fact]
    public void Los_mensajes_de_429_y_401_vienen_de_la_fuente_unica()
    {
        Assert.Contains("1 minuto", MensajesValidacion.DemasiadosIntentos);
        Assert.DoesNotContain("existe", MensajesValidacion.CredencialesInvalidas); // no revela si el correo existe
    }
}
