using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using TechAsset.Infrastructure.Tests.Bd;

namespace TechAsset.API.Tests;

/// <summary>
/// Matriz rol × endpoint (RN-09, S-10): 401 sin sesión, 403 para el rol que no corresponde y «cualquier otra respuesta» para quien
/// sí puede (con un Id inexistente o un cuerpo vacío para no tocar datos: llega al servicio y responde 400 o 404, nunca 401 ni 403).
/// </summary>
[Collection(ColeccionBd.Nombre)]
public class AutorizacionTests
{
    private const string Id = "00000000-0000-0000-0000-000000000001";

    /// <summary>(método, ruta, ¿puede el Administrador?, ¿el Responsable?, ¿el Colaborador?)</summary>
    public static readonly IEnumerable<object[]> Matriz =
    [
        // Sesión: cualquier persona con sesión válida puede renovarla (y sin sesión recibe 401)
        ["POST", "/api/auth/renovar", true, true, true],
        // Usuarios (RF-01 a RF-04): solo el Administrador (RN-09)
        ["GET", "/api/usuarios", true, false, false],
        ["GET", $"/api/usuarios/{Id}", true, false, false],
        ["POST", "/api/usuarios", true, false, false],
        ["PUT", $"/api/usuarios/{Id}", true, false, false],
        ["PATCH", $"/api/usuarios/{Id}/estado", true, false, false],
        // Equipos (RF-05 a RF-08): consultar todos; modificar Administrador y Responsable
        ["GET", "/api/equipos", true, true, true],
        ["GET", $"/api/equipos/{Id}", true, true, true],
        ["POST", "/api/equipos", true, true, false],
        ["PUT", $"/api/equipos/{Id}", true, true, false],
        ["PATCH", $"/api/equipos/{Id}/estado", true, true, false],
        // Préstamos (RF-09 a RF-12): el Administrador NO aprueba (S-10); solo el Colaborador solicita
        ["GET", "/api/prestamos", true, true, true],
        ["GET", "/api/prestamos/activos", true, true, false],
        ["GET", $"/api/prestamos/{Id}", true, true, true],
        ["POST", "/api/prestamos", false, false, true],
        ["POST", "/api/prestamos/directo", false, true, false],
        ["GET", "/api/colaboradores", false, true, false],
        ["POST", $"/api/prestamos/{Id}/aprobar", false, true, false],
        ["POST", $"/api/prestamos/{Id}/rechazar", false, true, false],
        ["POST", $"/api/prestamos/{Id}/devolucion", false, true, false],
        // Dashboard, reportes y movimientos (RF-13 a RF-17)
        ["GET", "/api/reportes/dashboard", true, true, false],
        ["GET", "/api/reportes/equipos-por-estado", true, true, false],
        ["GET", "/api/reportes/equipos-mas-utilizados", true, true, false],
        ["GET", "/api/reportes/prestamos-por-area", true, true, false],
        ["GET", "/api/movimientos", true, false, false],
    ];

    private static HttpRequestMessage Peticion(string metodo, string ruta) =>
        new(new HttpMethod(metodo), ruta)
        {
            Content = metodo is "POST" or "PUT" or "PATCH" ? JsonContent.Create(new { }) : null,
        };

    [TheoryBd]
    [MemberData(nameof(Matriz))]
    public async Task Sin_sesion_cada_endpoint_devuelve_401(string metodo, string ruta, bool admin, bool responsable, bool colaborador)
    {
        _ = (admin, responsable, colaborador);
        using var api = new ApiFactory();

        var respuesta = await api.CrearCliente().SendAsync(Peticion(metodo, ruta));

        Assert.Equal(HttpStatusCode.Unauthorized, respuesta.StatusCode);
    }

    [TheoryBd]
    [MemberData(nameof(Matriz))]
    public async Task Cada_rol_recibe_403_o_pasa_segun_la_matriz(string metodo, string ruta, bool admin, bool responsable, bool colaborador)
    {
        using var api = new ApiFactory();
        var casos = new[]
        {
            (Correo: EntornoBd.Administrador, Puede: admin),
            (Correo: EntornoBd.Responsable, Puede: responsable),
            (Correo: EntornoBd.Colaborador, Puede: colaborador),
        };

        foreach (var (correo, puede) in casos)
        {
            var respuesta = await (await api.ClienteComoAsync(correo)).SendAsync(Peticion(metodo, ruta));

            if (puede)
            {
                Assert.True(respuesta.StatusCode is not HttpStatusCode.Forbidden and not HttpStatusCode.Unauthorized,
                    $"{correo} debía poder {metodo} {ruta} y recibió {(int)respuesta.StatusCode}");
            }
            else
            {
                Assert.True(respuesta.StatusCode == HttpStatusCode.Forbidden,
                    $"{correo} no debía poder {metodo} {ruta} y recibió {(int)respuesta.StatusCode}");
                Assert.Equal("application/problem+json", respuesta.Content.Headers.ContentType?.MediaType);
            }
        }
    }

    [TheoryBd]
    [InlineData("/api/usuarios/00000000-0000-0000-0000-000000000001")]
    [InlineData("/api/equipos/00000000-0000-0000-0000-000000000001")]
    [InlineData("/api/prestamos/00000000-0000-0000-0000-000000000001")]
    [InlineData("/api/movimientos")]
    public async Task No_existe_DELETE_para_ningun_recurso_ni_siquiera_para_el_Administrador(string ruta)
    {
        using var api = new ApiFactory();

        var respuesta = await (await api.ClienteComoAsync(EntornoBd.Administrador)).DeleteAsync(ruta);

        Assert.True(respuesta.StatusCode is HttpStatusCode.MethodNotAllowed or HttpStatusCode.NotFound,
            $"DELETE {ruta} respondió {(int)respuesta.StatusCode}");
    }

    [FactBd]
    public async Task Me_devuelve_los_datos_de_la_sesion()
    {
        using var api = new ApiFactory();

        var respuesta = await (await api.ClienteComoAsync(EntornoBd.Colaborador)).GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        var cuerpo = await respuesta.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("ana.torres@innovatech.com.pe", cuerpo.GetProperty("correo").GetString());
        Assert.Equal("Colaborador", cuerpo.GetProperty("rol").GetString());
    }

    [FactBd]
    public async Task Un_token_con_la_firma_alterada_devuelve_401()
    {
        using var api = new ApiFactory();
        var cliente = await api.ClienteComoAsync(EntornoBd.Administrador);
        var token = cliente.DefaultRequestHeaders.Authorization!.Parameter!;
        cliente.DefaultRequestHeaders.Authorization = new("Bearer", token[..^3] + "abc");

        var respuesta = await cliente.GetAsync("/api/usuarios");

        Assert.Equal(HttpStatusCode.Unauthorized, respuesta.StatusCode);
    }

    [FactBd]
    public async Task El_403_de_un_colaborador_no_crea_nada()
    {
        using var api = new ApiFactory();
        var cliente = await api.ClienteComoAsync(EntornoBd.Colaborador);
        var antes = await EntornoBd.ContarAsync("SELECT count(*) FROM usuarios");

        var crear = await cliente.PostAsJsonAsync("/api/usuarios", new
        {
            nombres = "Rosa", apellidos = "Chávez", correo = "tst.rosa@innovatech.com.pe", area = "Ventas",
            rol = "ResponsableTecnologia", habilitado = true, contrasena = "Clave#1234",
        });

        Assert.Equal(HttpStatusCode.Forbidden, crear.StatusCode);
        Assert.Equal(antes, await EntornoBd.ContarAsync("SELECT count(*) FROM usuarios"));
    }
}
