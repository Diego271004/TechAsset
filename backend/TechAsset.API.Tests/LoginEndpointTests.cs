using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using TechAsset.Infrastructure.Tests.Bd;

namespace TechAsset.API.Tests;

[Collection(ColeccionBd.Nombre)]
public class LoginEndpointTests
{
    private const string Ruta = "/api/auth/login";

    private static async Task<JsonElement> Leer(HttpResponseMessage respuesta) =>
        await respuesta.Content.ReadFromJsonAsync<JsonElement>();

    [FactBd]
    public async Task Cuerpo_vacio_devuelve_400_con_errores_por_campo()
    {
        using var api = new ApiFactory();

        var respuesta = await api.CrearCliente().PostAsync(Ruta, content: null);

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
        Assert.Equal("application/problem+json", respuesta.Content.Headers.ContentType?.MediaType);
        var errores = (await Leer(respuesta)).GetProperty("errors");
        Assert.Equal(MensajesValidacion.CorreoVacio, errores.GetProperty("correo")[0].GetString());
        Assert.Equal(MensajesValidacion.ContrasenaVacia, errores.GetProperty("contrasena")[0].GetString());
    }

    [FactBd]
    public async Task El_login_real_con_el_hash_de_pgcrypto_devuelve_200_con_token_nombre_rol_y_el_Id_en_uuid()
    {
        using var api = new ApiFactory();
        var carla = await api.UsuarioAsync(EntornoBd.Administrador);

        var respuesta = await api.CrearCliente().PostAsJsonAsync(Ruta, new { correo = "Carla.Rojas@innovatech.com.pe ", contrasena = ApiFactory.Clave });

        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        var cuerpo = await Leer(respuesta);
        Assert.False(string.IsNullOrWhiteSpace(cuerpo.GetProperty("token").GetString()));
        Assert.Equal(carla.NombreCompleto, cuerpo.GetProperty("nombreCompleto").GetString());
        Assert.Equal("Administrador", cuerpo.GetProperty("rol").GetString());
        Assert.Equal(carla.Id, cuerpo.GetProperty("usuarioId").GetGuid());
        Assert.DoesNotContain("$2a$", cuerpo.GetRawText()); // jamás el hash
    }

    [FactBd]
    public async Task El_token_del_login_sirve_para_entrar_a_un_endpoint_protegido()
    {
        using var api = new ApiFactory();
        var cliente = api.CrearCliente();
        var login = await Leer(await cliente.PostAsJsonAsync(Ruta, new { correo = EntornoBd.Responsable, contrasena = ApiFactory.Clave }));
        cliente.DefaultRequestHeaders.Authorization = new("Bearer", login.GetProperty("token").GetString());

        var yo = await cliente.GetFromJsonAsync<JsonElement>("/api/auth/me");

        Assert.Equal(EntornoBd.Responsable, yo.GetProperty("correo").GetString());
        Assert.Equal("ResponsableTecnologia", yo.GetProperty("rol").GetString());
    }

    [TheoryBd]
    [InlineData(EntornoBd.Administrador, "clave-erronea")]
    [InlineData("nadie@innovatech.com.pe", null)]
    [InlineData(EntornoBd.Deshabilitado, null)] // usuario deshabilitado con la clave correcta
    public async Task Clave_erronea_usuario_inexistente_o_deshabilitado_dan_401_con_el_mismo_mensaje(string correo, string? contrasena)
    {
        using var api = new ApiFactory();

        var respuesta = await api.CrearCliente().PostAsJsonAsync(Ruta, new { correo, contrasena = contrasena ?? ApiFactory.Clave });

        Assert.Equal(HttpStatusCode.Unauthorized, respuesta.StatusCode);
        var cuerpo = await Leer(respuesta);
        Assert.Equal(MensajesValidacion.CredencialesInvalidas, cuerpo.GetProperty("mensaje").GetString());
        Assert.False(cuerpo.TryGetProperty("codigo", out _)); // el 401 es solo «mensaje»: no insinúa reglas ni campos
    }

    [FactBd]
    public async Task El_sexto_intento_en_un_minuto_devuelve_429_con_su_mensaje()
    {
        using var api = new ApiFactory();
        var cliente = api.CrearCliente();

        for (var intento = 1; intento <= 5; intento++)
        {
            var permitido = await cliente.PostAsJsonAsync(Ruta, new { correo = EntornoBd.Administrador, contrasena = "mal" });
            Assert.Equal(HttpStatusCode.Unauthorized, permitido.StatusCode);
        }

        var bloqueado = await cliente.PostAsJsonAsync(Ruta, new { correo = EntornoBd.Administrador, contrasena = "mal" });

        Assert.Equal(HttpStatusCode.TooManyRequests, bloqueado.StatusCode);
        Assert.Equal(MensajesValidacion.DemasiadosIntentos, (await Leer(bloqueado)).GetProperty("mensaje").GetString());
        Assert.Equal("60", bloqueado.Headers.GetValues("Retry-After").Single());
    }
}
