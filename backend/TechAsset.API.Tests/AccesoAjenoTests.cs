using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using TechAsset.Infrastructure.Tests.Bd;

namespace TechAsset.API.Tests;

/// <summary>
/// Acceso a recursos AJENOS por id (Fase 7, revisión de seguridad). La matriz rol × endpoint dice quién puede llamar a cada ruta;
/// aquí se comprueba lo que la matriz no ve: que quien SÍ puede llamar a una ruta no alcance datos de otra persona.
/// Contra la API completa y la base real con los datos de prueba.
/// </summary>
[Collection(ColeccionBd.Nombre)]
public class AccesoAjenoTests
{
    private static async Task<JsonElement> Leer(HttpResponseMessage respuesta) => await respuesta.Content.ReadFromJsonAsync<JsonElement>();

    /// <summary>Un préstamo de otra persona (no de Ana Torres) y uno de Ana, tomados de la base por SQL directo.</summary>
    private static async Task<(string Ajeno, string Propio)> PrestamosAsync()
    {
        var ajeno = (string)(await EntornoBd.ConsultarComoAdminAsync(
            "SELECT p.id::text FROM prestamos p JOIN usuarios u ON u.id = p.usuario_id WHERE u.correo <> 'ana.torres@innovatech.com.pe' LIMIT 1"))[0][0]!;
        var propio = (string)(await EntornoBd.ConsultarComoAdminAsync(
            "SELECT p.id::text FROM prestamos p JOIN usuarios u ON u.id = p.usuario_id WHERE u.correo = 'ana.torres@innovatech.com.pe' LIMIT 1"))[0][0]!;
        return (ajeno, propio);
    }

    [FactBd]
    public async Task Un_Colaborador_pidiendo_el_prestamo_de_otra_persona_recibe_404_igual_que_si_no_existiera()
    {
        using var api = new ApiFactory();
        var ana = await api.ClienteComoAsync(EntornoBd.Colaborador);
        var (ajeno, propio) = await PrestamosAsync();

        var delOtro = await ana.GetAsync($"/api/prestamos/{ajeno}");
        var inexistente = await ana.GetAsync($"/api/prestamos/{Guid.NewGuid()}");
        var suyo = await ana.GetAsync($"/api/prestamos/{propio}");

        Assert.Equal(HttpStatusCode.NotFound, delOtro.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, inexistente.StatusCode); // no distingue «no existe» de «es de otra persona»
        static string SinTraza(string cuerpo) => System.Text.RegularExpressions.Regex.Replace(cuerpo, "\"traceId\":\"[^\"]*\"", "");
        Assert.Equal(SinTraza(await delOtro.Content.ReadAsStringAsync()), SinTraza(await inexistente.Content.ReadAsStringAsync()));
        Assert.Equal(HttpStatusCode.OK, suyo.StatusCode);
    }

    [FactBd]
    public async Task Un_Colaborador_no_obtiene_prestamos_ajenos_ni_filtrando_por_otra_persona_ni_pidiendo_todo()
    {
        using var api = new ApiFactory();
        var ana = await api.ClienteComoAsync(EntornoBd.Colaborador);
        var otraPersona = (string)(await EntornoBd.ConsultarComoAdminAsync(
            "SELECT id::text FROM usuarios WHERE correo = 'luis.campos@innovatech.com.pe'"))[0][0]!;
        var miId = (await api.UsuarioAsync(EntornoBd.Colaborador)).Id;

        var filtrado = await Leer(await ana.GetAsync($"/api/prestamos?usuarioId={otraPersona}&tamano=100"));
        var todos = await Leer(await ana.GetAsync("/api/prestamos?tamano=100"));
        var porTexto = await Leer(await ana.GetAsync("/api/prestamos?texto=campos&tamano=100"));

        Assert.All(filtrado.GetProperty("elementos").EnumerateArray(), p => Assert.Equal(miId.ToString(), p.GetProperty("usuarioId").GetString()));
        Assert.All(todos.GetProperty("elementos").EnumerateArray(), p => Assert.Equal(miId.ToString(), p.GetProperty("usuarioId").GetString()));
        Assert.All(porTexto.GetProperty("elementos").EnumerateArray(), p => Assert.Equal(miId.ToString(), p.GetProperty("usuarioId").GetString()));
        Assert.Equal(
            await EntornoBd.ContarAsync("SELECT count(*) FROM prestamos p JOIN usuarios u ON u.id = p.usuario_id WHERE u.correo = 'ana.torres@innovatech.com.pe'"),
            todos.GetProperty("total").GetInt64());
    }

    [FactBd]
    public async Task Un_Colaborador_no_lee_usuarios_ni_el_suyo_ni_los_demas_y_no_ve_movimientos_ni_reportes()
    {
        using var api = new ApiFactory();
        var ana = await api.ClienteComoAsync(EntornoBd.Colaborador);
        var miId = (await api.UsuarioAsync(EntornoBd.Colaborador)).Id;
        var deOtro = (string)(await EntornoBd.ConsultarComoAdminAsync("SELECT id::text FROM usuarios WHERE correo = 'luis.campos@innovatech.com.pe'"))[0][0]!;

        foreach (var ruta in new[] { $"/api/usuarios/{miId}", $"/api/usuarios/{deOtro}", "/api/usuarios", "/api/movimientos", "/api/reportes/dashboard", "/api/colaboradores" })
        {
            Assert.Equal(HttpStatusCode.Forbidden, (await ana.GetAsync(ruta)).StatusCode);
        }
    }

    [FactBd]
    public async Task Al_solicitar_un_prestamo_el_responsable_es_siempre_quien_tiene_la_sesion_aunque_el_cuerpo_diga_otro_usuario()
    {
        using var api = new ApiFactory();
        var ana = await api.ClienteComoAsync(EntornoBd.Colaborador);
        var miId = (await api.UsuarioAsync(EntornoBd.Colaborador)).Id;
        var ajeno = (string)(await EntornoBd.ConsultarComoAdminAsync("SELECT id::text FROM usuarios WHERE correo = 'luis.campos@innovatech.com.pe'"))[0][0]!;
        var equipo = (string)(await EntornoBd.ConsultarComoAdminAsync("SELECT id::text FROM equipos WHERE estado = 'Disponible' ORDER BY codigo_patrimonial LIMIT 1"))[0][0]!;
        var hoy = DateTime.UtcNow.AddHours(-5);

        var respuesta = await ana.PostAsJsonAsync("/api/prestamos", new
        {
            equipoId = equipo,
            usuarioId = ajeno, // campo que la API no define: debe ignorarse
            fechaPrestamo = hoy.ToString("yyyy-MM-dd"),
            fechaDevolucion = hoy.AddDays(3).ToString("yyyy-MM-dd"),
        });

        Assert.Equal(HttpStatusCode.Created, respuesta.StatusCode);
        var creado = await Leer(respuesta);
        Assert.Equal(miId.ToString(), creado.GetProperty("usuarioId").GetString());
        Assert.Equal(
            1L,
            await EntornoBd.ContarAsync($"SELECT count(*) FROM prestamos WHERE id = '{creado.GetProperty("id").GetString()}' AND usuario_id = '{miId}'"));
        await EntornoBd.EjecutarComoAdminAsync($"DELETE FROM movimientos WHERE entidad_id = '{creado.GetProperty("id").GetString()}'; DELETE FROM prestamos WHERE id = '{creado.GetProperty("id").GetString()}'");
    }

    [FactBd]
    public async Task Un_Colaborador_no_aprueba_rechaza_ni_devuelve_prestamos_ni_los_propios()
    {
        using var api = new ApiFactory();
        var ana = await api.ClienteComoAsync(EntornoBd.Colaborador);
        var (_, propio) = await PrestamosAsync();

        foreach (var ruta in new[] { $"/api/prestamos/{propio}/aprobar", $"/api/prestamos/{propio}/rechazar", $"/api/prestamos/{propio}/devolucion" })
        {
            Assert.Equal(HttpStatusCode.Forbidden, (await ana.PostAsJsonAsync(ruta, new { })).StatusCode);
        }
    }

    [FactBd]
    public async Task Al_deshabilitar_a_una_persona_su_token_ya_emitido_deja_de_valer_de_inmediato()
    {
        using var api = new ApiFactory();
        var admin = await api.ClienteComoAsync(EntornoBd.Administrador);
        var correo = LimpiezaBd.CorreoUnico();
        var creado = await Leer(await admin.PostAsJsonAsync("/api/usuarios", new
        {
            nombres = "Rosa", apellidos = "Chávez", correo, area = "Ventas", rol = "Colaborador", habilitado = true, contrasena = "Clave#1234",
        }));
        var id = creado.GetProperty("id").GetGuid();
        var sesionDeRosa = api.CrearCliente(await api.UsuarioAsync(correo)); // token emitido mientras estaba habilitada

        var antes = await sesionDeRosa.GetAsync("/api/equipos?tamano=1");
        await admin.PatchAsJsonAsync($"/api/usuarios/{id}/estado", new { habilitado = false });
        var despues = await sesionDeRosa.GetAsync("/api/equipos?tamano=1");

        Assert.Equal(HttpStatusCode.OK, antes.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, despues.StatusCode);
    }

    [FactBd]
    public async Task Al_cambiar_el_rol_de_una_persona_su_token_anterior_deja_de_valer()
    {
        using var api = new ApiFactory();
        var admin = await api.ClienteComoAsync(EntornoBd.Administrador);
        var correo = LimpiezaBd.CorreoUnico();
        var creado = await Leer(await admin.PostAsJsonAsync("/api/usuarios", new
        {
            nombres = "Rosa", apellidos = "Chávez", correo, area = "Ventas", rol = "Colaborador", habilitado = true, contrasena = "Clave#1234",
        }));
        var id = creado.GetProperty("id").GetGuid();
        var sesionDeRosa = api.CrearCliente(await api.UsuarioAsync(correo));

        var cambio = await admin.PutAsJsonAsync($"/api/usuarios/{id}", new { nombres = "Rosa", apellidos = "Chávez", area = "Ventas", rol = "ResponsableTecnologia" });
        var despues = await sesionDeRosa.GetAsync("/api/equipos?tamano=1");

        Assert.Equal(HttpStatusCode.OK, cambio.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, despues.StatusCode); // el token dice Colaborador y la base dice Responsable: vuelve a iniciar sesión
    }
}
