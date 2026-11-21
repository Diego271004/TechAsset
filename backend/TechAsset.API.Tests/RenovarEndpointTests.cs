using System.Collections.Concurrent;
using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using TechAsset.Application.Common;
using TechAsset.Domain.Enums;
using TechAsset.Infrastructure.Tests.Bd;

namespace TechAsset.API.Tests;

/// <summary>
/// POST /api/auth/renovar contra la API completa y la base real: formato igual al del login, 401 en cada caso en que la sesión ya no
/// vale (sin token, firma alterada, vencido, persona deshabilitada, rol cambiado, sin inicio de sesión, límite absoluto), 429 y que
/// el token no se guarde en caché ni en los registros.
/// </summary>
[Collection(ColeccionBd.Nombre)]
public class RenovarEndpointTests
{
    private const string Ruta = "/api/auth/renovar";

    private static async Task<JsonElement> Leer(HttpResponseMessage respuesta) =>
        await respuesta.Content.ReadFromJsonAsync<JsonElement>();

    private static long InicioDe(string token) =>
        long.Parse(new JwtSecurityTokenHandler().ReadJwtToken(token).Claims.Single(c => c.Type == NombresDeClaims.SesionInicio).Value);

    private static async Task<JsonElement> IniciarSesion(HttpClient cliente, string correo) =>
        await Leer(await cliente.PostAsJsonAsync("/api/auth/login", new { correo, contrasena = ApiFactory.Clave }));

    private static async Task AssertSesionTerminada(HttpResponseMessage respuesta, string mensaje = MensajesValidacion.SesionTerminada)
    {
        Assert.Equal(HttpStatusCode.Unauthorized, respuesta.StatusCode);
        Assert.Equal(mensaje, (await Leer(respuesta)).GetProperty("mensaje").GetString());
    }

    // ---------------------------------------------------------------- el caso que sí renueva

    [FactBd]
    public async Task Renovar_con_una_sesion_valida_devuelve_200_con_el_mismo_formato_del_login()
    {
        using var api = new ApiFactory();
        var cliente = api.CrearCliente();
        var login = await IniciarSesion(cliente, EntornoBd.Responsable);
        cliente.DefaultRequestHeaders.Authorization = new("Bearer", login.GetProperty("token").GetString());

        var respuesta = await cliente.PostAsync(Ruta, content: null);

        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        var renovada = await Leer(respuesta);
        // Mismas propiedades, mismos datos de la persona, y expiraEn en UTC (termina en Z) como en el login.
        Assert.Equal(
            login.EnumerateObject().Select(p => p.Name).Order(),
            renovada.EnumerateObject().Select(p => p.Name).Order());
        Assert.Equal(login.GetProperty("usuarioId").GetGuid(), renovada.GetProperty("usuarioId").GetGuid());
        Assert.Equal(login.GetProperty("nombreCompleto").GetString(), renovada.GetProperty("nombreCompleto").GetString());
        Assert.Equal("ResponsableTecnologia", renovada.GetProperty("rol").GetString());
        Assert.EndsWith("Z", renovada.GetProperty("expiraEn").GetString());
        Assert.False(string.IsNullOrWhiteSpace(renovada.GetProperty("token").GetString()));
    }

    [FactBd]
    public async Task El_token_renovado_conserva_el_inicio_real_y_sirve_para_entrar_a_un_endpoint_protegido()
    {
        using var api = new ApiFactory();
        var cliente = api.CrearCliente();
        var login = await IniciarSesion(cliente, EntornoBd.Colaborador);
        cliente.DefaultRequestHeaders.Authorization = new("Bearer", login.GetProperty("token").GetString());

        var renovada = await Leer(await cliente.PostAsync(Ruta, content: null));
        var nuevoToken = renovada.GetProperty("token").GetString()!;
        cliente.DefaultRequestHeaders.Authorization = new("Bearer", nuevoToken);
        var yo = await cliente.GetFromJsonAsync<JsonElement>("/api/auth/me");

        Assert.Equal(EntornoBd.Colaborador, yo.GetProperty("correo").GetString());
        Assert.Equal(InicioDe(login.GetProperty("token").GetString()!), InicioDe(nuevoToken)); // no se reinicia la cuenta de las 12 horas
    }

    [FactBd]
    public async Task La_respuesta_no_se_guarda_en_cache_porque_lleva_el_token()
    {
        using var api = new ApiFactory();

        var respuesta = await (await api.ClienteComoAsync(EntornoBd.Colaborador)).PostAsync(Ruta, content: null);

        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        Assert.Contains("no-store", respuesta.Headers.CacheControl?.ToString());
    }

    // ---------------------------------------------------------------- 401: la sesión ya no vale

    [FactBd]
    public async Task Sin_token_devuelve_401_con_el_cuerpo_mensaje_de_la_API()
    {
        using var api = new ApiFactory();

        await AssertSesionTerminada(await api.CrearCliente().PostAsync(Ruta, content: null));
    }

    [FactBd]
    public async Task Un_token_con_la_firma_alterada_devuelve_401()
    {
        using var api = new ApiFactory();
        var cliente = await api.ClienteComoAsync(EntornoBd.Administrador);
        var token = cliente.DefaultRequestHeaders.Authorization!.Parameter!;
        cliente.DefaultRequestHeaders.Authorization = new("Bearer", token[..^3] + (token[^3] == 'A' ? "BBB" : "AAA"));

        await AssertSesionTerminada(await cliente.PostAsync(Ruta, content: null));
    }

    [FactBd]
    public async Task Un_token_vencido_devuelve_401_y_no_se_renueva()
    {
        using var api = new ApiFactory();
        var ana = await api.UsuarioAsync(EntornoBd.Colaborador);
        var ahora = DateTime.UtcNow;
        var vencido = api.EmitirToken(ana, desde: ahora.AddMinutes(-61), hasta: ahora.AddMinutes(-1), inicioDeSesion: ahora.AddMinutes(-61));

        await AssertSesionTerminada(await api.CrearClienteConToken(vencido).PostAsync(Ruta, content: null));
    }

    [FactBd]
    public async Task Una_persona_deshabilitada_no_renueva_aunque_su_token_siga_sin_vencer()
    {
        using var api = new ApiFactory();
        var admin = await api.ClienteComoAsync(EntornoBd.Administrador);
        var rosa = await DatosTst.UsuarioAsync(api.Services, RolUsuario.Colaborador);
        var sesionDeRosa = api.CrearCliente(rosa); // token emitido mientras estaba habilitada

        var antes = await sesionDeRosa.PostAsync(Ruta, content: null);
        var deshabilitar = await admin.PatchAsJsonAsync($"/api/usuarios/{rosa.Id}/estado", new { habilitado = false });
        var despues = await sesionDeRosa.PostAsync(Ruta, content: null);

        Assert.Equal(HttpStatusCode.OK, antes.StatusCode);
        Assert.Equal(HttpStatusCode.OK, deshabilitar.StatusCode);
        await AssertSesionTerminada(despues); // 401: no se emite ningún token nuevo
    }

    [FactBd]
    public async Task Una_persona_deshabilitada_desde_el_inicio_tampoco_renueva()
    {
        using var api = new ApiFactory();

        await AssertSesionTerminada(await api.CrearCliente(await api.UsuarioAsync(EntornoBd.Deshabilitado)).PostAsync(Ruta, content: null));
    }

    [FactBd]
    public async Task Una_persona_con_el_rol_cambiado_no_renueva_con_el_token_anterior()
    {
        using var api = new ApiFactory();
        var admin = await api.ClienteComoAsync(EntornoBd.Administrador);
        var rosa = await DatosTst.UsuarioAsync(api.Services, RolUsuario.Colaborador);
        var sesionDeRosa = api.CrearCliente(rosa);

        var antes = await sesionDeRosa.PostAsync(Ruta, content: null);
        var cambio = await admin.PutAsJsonAsync($"/api/usuarios/{rosa.Id}", new
        {
            nombres = rosa.Nombres, apellidos = rosa.Apellidos, area = rosa.Area, rol = "ResponsableTecnologia",
        });
        var despues = await sesionDeRosa.PostAsync(Ruta, content: null);

        Assert.Equal(HttpStatusCode.OK, antes.StatusCode);
        Assert.Equal(HttpStatusCode.OK, cambio.StatusCode);
        await AssertSesionTerminada(despues); // el token dice Colaborador y la base dice Responsable
    }

    [FactBd]
    public async Task Un_token_cuyo_rol_no_es_el_de_la_base_no_renueva()
    {
        using var api = new ApiFactory();
        var ana = await api.UsuarioAsync(EntornoBd.Colaborador);
        var ahora = DateTime.UtcNow;
        var disfrazado = api.EmitirToken(ana, ahora, ahora.AddMinutes(30), ahora, rol: "Administrador");

        await AssertSesionTerminada(await api.CrearClienteConToken(disfrazado).PostAsync(Ruta, content: null));
    }

    // ---------------------------------------------------------------- duración máxima absoluta

    [FactBd]
    public async Task Una_sesion_que_supero_su_duracion_maxima_recibe_401_con_el_mensaje_de_sesion_maxima()
    {
        using var api = new ApiFactory();
        var ana = await api.UsuarioAsync(EntornoBd.Colaborador);
        var ahora = DateTime.UtcNow;
        // El token todavía no vence (media hora más), pero la sesión empezó hace 750 minutos y el máximo son 720.
        var token = api.EmitirToken(ana, desde: ahora.AddMinutes(-30), hasta: ahora.AddMinutes(30), inicioDeSesion: ahora.AddMinutes(-750));

        await AssertSesionTerminada(await api.CrearClienteConToken(token).PostAsync(Ruta, content: null), MensajesValidacion.SesionMaxima);
    }

    [FactBd]
    public async Task Un_token_sin_inicio_de_sesion_no_se_renueva_y_pide_iniciar_sesion_de_nuevo()
    {
        using var api = new ApiFactory();
        var ana = await api.UsuarioAsync(EntornoBd.Colaborador);
        var ahora = DateTime.UtcNow;
        var antiguo = api.EmitirToken(ana, ahora, ahora.AddMinutes(30), inicioDeSesion: null);

        await AssertSesionTerminada(await api.CrearClienteConToken(antiguo).PostAsync(Ruta, content: null));
    }

    [FactBd]
    public async Task Renovar_cerca_del_limite_no_alarga_la_sesion_mas_alla_de_las_12_horas()
    {
        using var api = new ApiFactory();
        var ana = await api.UsuarioAsync(EntornoBd.Colaborador);
        var ahora = DateTime.UtcNow;
        var inicio = ahora.AddMinutes(-710); // faltan 10 minutos para el máximo
        var token = api.EmitirToken(ana, desde: ahora.AddMinutes(-5), hasta: ahora.AddMinutes(5), inicioDeSesion: inicio);

        var respuesta = await api.CrearClienteConToken(token).PostAsync(Ruta, content: null);

        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        var renovada = await Leer(respuesta);
        var expiraEn = renovada.GetProperty("expiraEn").GetDateTime().ToUniversalTime();
        Assert.True(expiraEn <= inicio.AddMinutes(720).AddSeconds(1), $"vence {expiraEn:O}, pasado el límite absoluto");
        Assert.True(expiraEn < ahora.AddMinutes(60), "con 10 minutos de margen no debe dar los 60 normales");
        var inicioUnix = new DateTimeOffset(inicio).ToUnixTimeSeconds();
        Assert.InRange(InicioDe(renovada.GetProperty("token").GetString()!), inicioUnix - 1, inicioUnix + 1);
    }

    // ---------------------------------------------------------------- límite de intentos

    [FactBd]
    public async Task La_renovacion_numero_once_en_un_minuto_devuelve_429_y_otra_persona_no_se_ve_afectada()
    {
        using var api = new ApiFactory();
        var ana = await api.ClienteComoAsync(EntornoBd.Colaborador);
        var mario = await api.ClienteComoAsync(EntornoBd.Responsable);

        for (var i = 1; i <= 10; i++)
        {
            Assert.Equal(HttpStatusCode.OK, (await ana.PostAsync(Ruta, content: null)).StatusCode);
        }
        var onceava = await ana.PostAsync(Ruta, content: null);
        var deOtra = await mario.PostAsync(Ruta, content: null);

        Assert.Equal(HttpStatusCode.TooManyRequests, onceava.StatusCode);
        Assert.Equal("60", onceava.Headers.RetryAfter?.Delta?.TotalSeconds.ToString());
        Assert.Equal(MensajesValidacion.DemasiadosIntentos, (await Leer(onceava)).GetProperty("mensaje").GetString());
        Assert.Equal(HttpStatusCode.OK, deOtra.StatusCode); // el límite es por persona, no global
    }

    [FactBd]
    public async Task Sin_token_el_limite_tambien_se_aplica_por_IP_y_la_peticion_once_devuelve_429()
    {
        using var api = new ApiFactory();
        var sinSesion = api.CrearCliente();

        for (var i = 1; i <= 10; i++)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, (await sinSesion.PostAsync(Ruta, content: null)).StatusCode);
        }
        var onceava = await sinSesion.PostAsync(Ruta, content: null);

        Assert.Equal(HttpStatusCode.TooManyRequests, onceava.StatusCode);
        Assert.Equal("60", onceava.Headers.RetryAfter?.Delta?.TotalSeconds.ToString());
        Assert.Equal(MensajesValidacion.DemasiadosIntentos, (await Leer(onceava)).GetProperty("mensaje").GetString());
    }

    [FactBd]
    public async Task Con_un_token_invalido_el_limite_tambien_se_aplica_por_IP()
    {
        using var api = new ApiFactory();
        var conBasura = api.CrearClienteConToken("esto.no.es-un-token");

        for (var i = 1; i <= 10; i++)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, (await conBasura.PostAsync(Ruta, content: null)).StatusCode);
        }

        Assert.Equal(HttpStatusCode.TooManyRequests, (await conBasura.PostAsync(Ruta, content: null)).StatusCode);
    }

    [FactBd]
    public async Task El_limite_por_IP_de_quien_no_tiene_sesion_no_bloquea_a_una_persona_con_sesion_valida()
    {
        using var api = new ApiFactory();
        var sinSesion = api.CrearCliente();
        var ana = await api.ClienteComoAsync(EntornoBd.Colaborador);
        for (var i = 1; i <= 11; i++)
        {
            await sinSesion.PostAsync(Ruta, content: null); // agota el límite de la IP
        }

        var deAna = await ana.PostAsync(Ruta, content: null);

        Assert.Equal(HttpStatusCode.TooManyRequests, (await sinSesion.PostAsync(Ruta, content: null)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, deAna.StatusCode); // la partición de una persona con sesión es la suya, no la de la IP
    }

    // ---------------------------------------------------------------- el token no se registra

    private sealed class RegistroCapturado : ILoggerProvider
    {
        public ConcurrentQueue<string> Mensajes { get; } = new();

        public ILogger CreateLogger(string categoria) => new Capturador(this);

        public void Dispose() { }

        private sealed class Capturador(RegistroCapturado dueno) : ILogger
        {
            public IDisposable? BeginScope<TState>(TState estado) where TState : notnull => null;

            public bool IsEnabled(LogLevel nivel) => true;

            public void Log<TState>(LogLevel nivel, EventId evento, TState estado, Exception? error, Func<TState, Exception?, string> formato) =>
                dueno.Mensajes.Enqueue(formato(estado, error) + " " + error);
        }
    }

    [FactBd]
    public async Task El_token_no_aparece_en_ningun_registro_ni_en_el_login_ni_en_la_renovacion()
    {
        var registro = new RegistroCapturado();
        using var api = new ApiFactory();
        // Todas las categorías en Trace: el caso más verboso. Con los niveles por defecto la ruta feliz casi no registra nada.
        using var conRegistro = api.WithWebHostBuilder(constructor =>
        {
            constructor.UseSetting("Logging:LogLevel:Default", "Trace");
            constructor.UseSetting("Logging:LogLevel:Microsoft.AspNetCore", "Trace");
            constructor.UseSetting("Logging:LogLevel:Microsoft.EntityFrameworkCore", "Trace");
            constructor.ConfigureLogging(logging =>
            {
                logging.SetMinimumLevel(LogLevel.Trace);
                logging.AddProvider(registro);
            });
        });
        var cliente = conRegistro.CreateClient();

        var login = await IniciarSesion(cliente, EntornoBd.Colaborador);
        var tokenLogin = login.GetProperty("token").GetString()!;
        cliente.DefaultRequestHeaders.Authorization = new("Bearer", tokenLogin);
        var renovada = await Leer(await cliente.PostAsync(Ruta, content: null));
        var tokenRenovado = renovada.GetProperty("token").GetString()!;

        Assert.NotEmpty(registro.Mensajes); // la captura funciona: el servidor sí registró cosas
        var todo = string.Join('\n', registro.Mensajes);
        Assert.DoesNotContain(tokenLogin, todo);
        Assert.DoesNotContain(tokenRenovado, todo);
        Assert.DoesNotContain(tokenLogin.Split('.')[1], todo); // ni siquiera el cuerpo del token
    }
}
