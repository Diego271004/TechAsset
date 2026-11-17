using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using TechAsset.Application.Common;

namespace TechAsset.API.Tests;

/// <summary>Autorización por rol (RN-09 y permisos): 401 sin sesión, 403 con otro rol.</summary>
public class AutorizacionTests
{
    private static readonly object UsuarioValido = new
    {
        nombreCompleto = "Rosa Chávez",
        correo = "rosa.chavez@innovatech.com.pe",
        rol = "ResponsableTecnologia",
        activo = true,
        contrasena = "Clave#123",
    };

    [Theory]
    [InlineData("/api/auth/me")]
    [InlineData("/api/usuarios")]
    public async Task Sin_sesion_los_endpoints_protegidos_devuelven_401(string ruta)
    {
        using var api = new ApiFactory();

        var respuesta = await api.CrearCliente().GetAsync(ruta);

        Assert.Equal(HttpStatusCode.Unauthorized, respuesta.StatusCode);
    }

    [Fact]
    public async Task Me_devuelve_los_datos_de_la_sesion()
    {
        using var api = new ApiFactory();

        var respuesta = await api.CrearCliente(api.Colaborador).GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.OK, respuesta.StatusCode);
        var cuerpo = await respuesta.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("ana.torres@innovatech.com.pe", cuerpo.GetProperty("correo").GetString());
        Assert.Equal("Colaborador", cuerpo.GetProperty("rol").GetString());
    }

    [Fact]
    public async Task Un_token_con_la_firma_alterada_devuelve_401()
    {
        using var api = new ApiFactory();
        var cliente = api.CrearCliente(api.Administrador);
        var token = cliente.DefaultRequestHeaders.Authorization!.Parameter!;
        cliente.DefaultRequestHeaders.Authorization = new("Bearer", token[..^3] + "abc");

        var respuesta = await cliente.GetAsync("/api/usuarios");

        Assert.Equal(HttpStatusCode.Unauthorized, respuesta.StatusCode);
    }

    [Theory]
    [InlineData("colaborador")]
    [InlineData("responsable")]
    public async Task Los_usuarios_solo_los_gestiona_el_Administrador_y_el_403_es_ProblemDetails(string rol)
    {
        using var api = new ApiFactory();
        var cliente = api.CrearCliente(rol == "colaborador" ? api.Colaborador : api.Responsable);

        var listar = await cliente.GetAsync("/api/usuarios");
        var crear = await cliente.PostAsJsonAsync("/api/usuarios", UsuarioValido);

        Assert.Equal(HttpStatusCode.Forbidden, listar.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, crear.StatusCode);
        Assert.Equal("application/problem+json", listar.Content.Headers.ContentType?.MediaType);
        Assert.DoesNotContain(api.Usuarios.Usuarios, usuario => usuario.Correo == "rosa.chavez@innovatech.com.pe");
    }

    [Fact]
    public async Task El_Administrador_registra_y_lista_usuarios()
    {
        using var api = new ApiFactory();
        var cliente = api.CrearCliente(api.Administrador);

        var crear = await cliente.PostAsJsonAsync("/api/usuarios", UsuarioValido);
        var listar = await cliente.GetFromJsonAsync<JsonElement>("/api/usuarios?rol=ResponsableTecnologia");

        Assert.Equal(HttpStatusCode.Created, crear.StatusCode);
        Assert.Equal(2, listar.GetArrayLength());
        Assert.Contains(api.Usuarios.Usuarios, usuario => usuario.Correo == "rosa.chavez@innovatech.com.pe");
        Assert.DoesNotContain("Clave#123", await crear.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Un_rol_invalido_en_el_filtro_devuelve_400()
    {
        using var api = new ApiFactory();

        var respuesta = await api.CrearCliente(api.Administrador).GetAsync("/api/usuarios?rol=Dios");

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
    }

    [Fact]
    public async Task Un_usuario_invalido_devuelve_400_con_errores_por_campo_y_un_correo_repetido_su_mensaje()
    {
        using var api = new ApiFactory();
        var cliente = api.CrearCliente(api.Administrador);

        var vacio = await cliente.PostAsync("/api/usuarios", content: null);
        var repetido = await cliente.PostAsJsonAsync("/api/usuarios", new
        {
            nombreCompleto = "Otra Ana",
            correo = "ANA.TORRES@innovatech.com.pe",
            rol = "Colaborador",
            activo = true,
            contrasena = "Clave#123",
        });

        Assert.Equal(HttpStatusCode.BadRequest, vacio.StatusCode);
        var erroresVacio = (await vacio.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        Assert.Equal(MensajesValidacion.NombreCompletoVacio, erroresVacio.GetProperty("nombreCompleto")[0].GetString());
        Assert.Equal(HttpStatusCode.BadRequest, repetido.StatusCode);
        var erroresRepetido = (await repetido.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        Assert.Equal(MensajesValidacion.CorreoYaRegistrado, erroresRepetido.GetProperty("correo")[0].GetString());
    }
}
