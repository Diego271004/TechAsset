using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using TechAsset.Infrastructure.Tests.Bd;

namespace TechAsset.API.Tests;

/// <summary>Los siete escenarios del caso por HTTP, con la API completa y la base real; cada respuesta se contrasta con la base.</summary>
[Collection(ColeccionBd.Nombre)]
public class FlujosDelCasoTests : IAsyncLifetime
{
    public Task InitializeAsync() => EntornoBd.Disponible ? LimpiezaBd.LimpiarAsync() : Task.CompletedTask;

    public Task DisposeAsync() => EntornoBd.Disponible ? LimpiezaBd.LimpiarAsync() : Task.CompletedTask;

    private static async Task<JsonElement> Leer(HttpResponseMessage respuesta) => await respuesta.Content.ReadFromJsonAsync<JsonElement>();

    private static object UsuarioNuevo(string correo, string rol = "Colaborador") => new
    {
        nombres = "Rosa", apellidos = "Chávez", correo, area = "Ventas", rol, habilitado = true, contrasena = "Clave#1234",
    };

    private static object EquipoNuevo(string codigo) => new { codigoPatrimonial = codigo, nombre = "Laptop de prueba", categoria = "Laptops", marca = "Dell" };

    private static string Hoy => DateTime.UtcNow.AddHours(-5).ToString("yyyy-MM-dd");

    private static string EnDias(int dias) => DateTime.UtcNow.AddHours(-5).AddDays(dias).ToString("yyyy-MM-dd");

    // ------------------------------------------------------------ escenario 1: registrar usuario

    [FactBd]
    public async Task Escenario1_registrar_un_usuario_lo_guarda_con_hash_y_el_nuevo_usuario_puede_iniciar_sesion()
    {
        using var api = new ApiFactory();
        var correo = LimpiezaBd.CorreoUnico();

        var creado = await (await api.ClienteComoAsync(EntornoBd.Administrador)).PostAsJsonAsync("/api/usuarios", UsuarioNuevo(correo));

        Assert.Equal(HttpStatusCode.Created, creado.StatusCode);
        var texto = await creado.Content.ReadAsStringAsync();
        Assert.DoesNotContain("Clave#1234", texto);
        Assert.DoesNotContain("contrasena", texto, StringComparison.OrdinalIgnoreCase);
        var hash = (string)(await EntornoBd.ConsultarComoAdminAsync($"SELECT contrasena_hash FROM usuarios WHERE correo = '{correo}'"))[0][0]!;
        Assert.StartsWith("$2", hash);
        var login = await api.CrearCliente().PostAsJsonAsync("/api/auth/login", new { correo, contrasena = "Clave#1234" });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
    }

    [FactBd]
    public async Task Escenario1_un_correo_repetido_en_otra_forma_devuelve_409_con_el_campo_y_un_formulario_vacio_400()
    {
        using var api = new ApiFactory();
        var admin = await api.ClienteComoAsync(EntornoBd.Administrador);

        var repetido = await admin.PostAsJsonAsync("/api/usuarios", UsuarioNuevo("ANA.TORRES@innovatech.com.pe"));
        var vacio = await admin.PostAsync("/api/usuarios", content: null);

        Assert.Equal(HttpStatusCode.Conflict, repetido.StatusCode);
        var cuerpo = await Leer(repetido);
        Assert.Equal((MensajesValidacion.CorreoYaRegistrado, "RN-08", "correo"),
            (cuerpo.GetProperty("mensaje").GetString(), cuerpo.GetProperty("codigo").GetString(), cuerpo.GetProperty("campo").GetString()));
        Assert.Equal(HttpStatusCode.BadRequest, vacio.StatusCode);
        var errores = (await Leer(vacio)).GetProperty("errors");
        Assert.Equal(MensajesValidacion.NombresVacios, errores.GetProperty("nombres")[0].GetString());
        Assert.Equal(MensajesValidacion.ContrasenaInicialVacia, errores.GetProperty("contrasena")[0].GetString());
    }

    [FactBd]
    public async Task RN09_el_Administrador_deshabilita_a_otro_usuario_que_ya_no_inicia_sesion_y_no_puede_deshabilitarse_a_si_mismo()
    {
        using var api = new ApiFactory();
        var admin = await api.ClienteComoAsync(EntornoBd.Administrador);
        var correo = LimpiezaBd.CorreoUnico();
        var creado = await Leer(await admin.PostAsJsonAsync("/api/usuarios", UsuarioNuevo(correo)));
        var id = creado.GetProperty("id").GetGuid();
        var yo = (await api.UsuarioAsync(EntornoBd.Administrador)).Id;

        var deshabilitado = await admin.PatchAsJsonAsync($"/api/usuarios/{id}/estado", new { habilitado = false });
        var loginPosterior = await api.CrearCliente().PostAsJsonAsync("/api/auth/login", new { correo, contrasena = "Clave#1234" });
        var propio = await admin.PatchAsJsonAsync($"/api/usuarios/{yo}/estado", new { habilitado = false });

        Assert.Equal(HttpStatusCode.OK, deshabilitado.StatusCode);
        Assert.False((await Leer(deshabilitado)).GetProperty("habilitado").GetBoolean());
        Assert.Equal(HttpStatusCode.Unauthorized, loginPosterior.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, propio.StatusCode);
        Assert.Equal(MensajesValidacion.NoPuedeDeshabilitarseASiMismo, (await Leer(propio)).GetProperty("mensaje").GetString());
        Assert.Equal(1, await EntornoBd.ContarAsync($"SELECT count(*) FROM movimientos WHERE entidad_id = '{id}' AND accion = 'Deshabilitar'"));
    }

    [FactBd]
    public async Task RN09_el_Responsable_no_deshabilita_usuarios()
    {
        using var api = new ApiFactory();
        var ana = await api.UsuarioAsync(EntornoBd.Colaborador);

        var respuesta = await (await api.ClienteComoAsync(EntornoBd.Responsable)).PatchAsJsonAsync($"/api/usuarios/{ana.Id}/estado", new { habilitado = false });

        Assert.Equal(HttpStatusCode.Forbidden, respuesta.StatusCode);
        Assert.Equal("true", ((string)(await EntornoBd.ConsultarComoAdminAsync($"SELECT estado::text FROM usuarios WHERE id = '{ana.Id}'"))[0][0]!));
    }

    // ------------------------------------------------------------ escenario 2: registrar equipo

    [FactBd]
    public async Task Escenario2_registrar_un_equipo_lo_deja_Disponible_con_el_codigo_normalizado()
    {
        using var api = new ApiFactory();
        var codigo = LimpiezaBd.CodigoUnico();

        var respuesta = await (await api.ClienteComoAsync(EntornoBd.Responsable)).PostAsJsonAsync("/api/equipos", EquipoNuevo(codigo.ToLowerInvariant()));

        Assert.Equal(HttpStatusCode.Created, respuesta.StatusCode);
        var cuerpo = await Leer(respuesta);
        Assert.Equal((codigo, "Disponible"), (cuerpo.GetProperty("codigoPatrimonial").GetString(), cuerpo.GetProperty("estado").GetString()));
        Assert.Equal(1, await EntornoBd.ContarAsync($"SELECT count(*) FROM equipos WHERE codigo_patrimonial = '{codigo}'"));
    }

    [FactBd]
    public async Task RN07_un_codigo_repetido_devuelve_409_con_el_campo_y_no_crea_otro_equipo()
    {
        using var api = new ApiFactory();

        var respuesta = await (await api.ClienteComoAsync(EntornoBd.Responsable)).PostAsJsonAsync("/api/equipos", EquipoNuevo("inv-0001"));

        Assert.Equal(HttpStatusCode.Conflict, respuesta.StatusCode);
        var cuerpo = await Leer(respuesta);
        Assert.Equal(("RN-07", "codigoPatrimonial"), (cuerpo.GetProperty("codigo").GetString(), cuerpo.GetProperty("campo").GetString()));
        Assert.Equal(1, await EntornoBd.ContarAsync("SELECT count(*) FROM equipos WHERE codigo_patrimonial = 'INV-0001'"));
    }

    [FactBd]
    public async Task RF08_cambiar_el_estado_de_un_equipo_y_la_regla_de_prestamo_activo()
    {
        using var api = new ApiFactory();
        var responsable = await api.ClienteComoAsync(EntornoBd.Responsable);
        var idLibre = (await Leer(await responsable.PostAsJsonAsync("/api/equipos", EquipoNuevo(LimpiezaBd.CodigoUnico())))).GetProperty("id").GetGuid();
        var idPrestado = (await EntornoBd.ConsultarComoAdminAsync("SELECT id FROM equipos WHERE codigo_patrimonial = 'INV-0002'"))[0][0];

        var libre = await responsable.PatchAsJsonAsync($"/api/equipos/{idLibre}/estado", new { estado = "Mantenimiento" });
        var prestado = await responsable.PatchAsJsonAsync($"/api/equipos/{idPrestado}/estado", new { estado = "Baja" });
        var invalido = await responsable.PatchAsJsonAsync($"/api/equipos/{idLibre}/estado", new { estado = "Perdido" });

        Assert.Equal(HttpStatusCode.OK, libre.StatusCode);
        Assert.Equal("Mantenimiento", (await Leer(libre)).GetProperty("estado").GetString());
        Assert.Equal(HttpStatusCode.Conflict, prestado.StatusCode);
        Assert.Equal(MensajesValidacion.EquipoConPrestamoActivo, (await Leer(prestado)).GetProperty("mensaje").GetString());
        Assert.Equal(HttpStatusCode.BadRequest, invalido.StatusCode);
        Assert.Equal("Prestado", (string)(await EntornoBd.ConsultarComoAdminAsync("SELECT estado FROM equipos WHERE codigo_patrimonial = 'INV-0002'"))[0][0]!);
    }

    // ------------------------------------------------------------ escenarios 3 y 4: préstamo y devolución

    [FactBd]
    public async Task Escenarios_3_y_4_solicitar_aprobar_y_devolver_por_HTTP_con_el_equipo_y_los_movimientos_en_su_sitio()
    {
        using var api = new ApiFactory();
        var codigo = LimpiezaBd.CodigoUnico();
        var responsable = await api.ClienteComoAsync(EntornoBd.Responsable);
        var colaborador = await api.ClienteComoAsync(EntornoBd.Colaborador);
        var equipoId = (await Leer(await responsable.PostAsJsonAsync("/api/equipos", EquipoNuevo(codigo)))).GetProperty("id").GetGuid();

        var solicitud = await colaborador.PostAsJsonAsync("/api/prestamos", new { equipoId, fechaPrestamo = Hoy, fechaDevolucion = EnDias(5) });
        Assert.Equal(HttpStatusCode.Created, solicitud.StatusCode);
        var prestamo = await Leer(solicitud);
        var id = prestamo.GetProperty("id").GetGuid();
        Assert.Equal("Pendiente", prestamo.GetProperty("estado").GetString());
        Assert.Equal((await api.UsuarioAsync(EntornoBd.Colaborador)).Id, prestamo.GetProperty("usuarioId").GetGuid());
        Assert.Equal("Disponible", await DatosTst.EstadoDeEquipoAsync(equipoId));

        var aprobado = await responsable.PostAsync($"/api/prestamos/{id}/aprobar", content: null);
        Assert.Equal(HttpStatusCode.OK, aprobado.StatusCode);
        var cuerpoAprobado = await Leer(aprobado);
        Assert.Equal("Activo", cuerpoAprobado.GetProperty("estado").GetString());
        Assert.Equal((await api.UsuarioAsync(EntornoBd.Responsable)).Id, cuerpoAprobado.GetProperty("aprobadoPorId").GetGuid());
        Assert.Equal("Prestado", await DatosTst.EstadoDeEquipoAsync(equipoId));

        var sinObservaciones = await responsable.PostAsJsonAsync($"/api/prestamos/{id}/devolucion", new { observaciones = "  " });
        Assert.Equal(HttpStatusCode.BadRequest, sinObservaciones.StatusCode);
        Assert.Equal(MensajesValidacion.ObservacionesVacias, (await Leer(sinObservaciones)).GetProperty("errors").GetProperty("observaciones")[0].GetString());
        Assert.Equal("Activo", await DatosTst.EstadoDePrestamoAsync(id));

        var devuelto = await responsable.PostAsJsonAsync($"/api/prestamos/{id}/devolucion", new { fechaDevolucionReal = Hoy, observaciones = "Entregado completo." });
        Assert.Equal(HttpStatusCode.OK, devuelto.StatusCode);
        var cuerpoDevuelto = await Leer(devuelto);
        Assert.Equal(("Devuelto", "Entregado completo.", Hoy),
            (cuerpoDevuelto.GetProperty("estado").GetString(), cuerpoDevuelto.GetProperty("observacion").GetString(), cuerpoDevuelto.GetProperty("fechaDevolucionReal").GetString()));
        Assert.Equal("Disponible", await DatosTst.EstadoDeEquipoAsync(equipoId));
        // Registrar equipo, Solicitar, Aprobar, Prestar, Devolver y Liberar.
        Assert.Equal(6, await EntornoBd.ContarAsync($"SELECT count(*) FROM movimientos WHERE entidad_id IN ('{id}', '{equipoId}')"));
    }

    [FactBd]
    public async Task S10_el_Administrador_no_aprueba_aunque_el_prestamo_exista()
    {
        using var api = new ApiFactory();
        var responsable = await api.ClienteComoAsync(EntornoBd.Responsable);
        var equipoId = (await Leer(await responsable.PostAsJsonAsync("/api/equipos", EquipoNuevo(LimpiezaBd.CodigoUnico())))).GetProperty("id").GetGuid();
        var id = (await Leer(await (await api.ClienteComoAsync(EntornoBd.Colaborador))
            .PostAsJsonAsync("/api/prestamos", new { equipoId, fechaPrestamo = Hoy, fechaDevolucion = EnDias(2) }))).GetProperty("id").GetGuid();

        var intento = await (await api.ClienteComoAsync(EntornoBd.Administrador)).PostAsync($"/api/prestamos/{id}/aprobar", content: null);

        Assert.Equal(HttpStatusCode.Forbidden, intento.StatusCode);
        Assert.Equal("Pendiente", await DatosTst.EstadoDePrestamoAsync(id));
    }

    [FactBd]
    public async Task RN01_a_RN04_las_reglas_del_prestamo_responden_409_o_400_con_su_codigo()
    {
        using var api = new ApiFactory();
        var colaborador = await api.ClienteComoAsync(EntornoBd.Colaborador);
        async Task<Guid> IdDe(string codigo) =>
            (Guid)(await EntornoBd.ConsultarComoAdminAsync($"SELECT id FROM equipos WHERE codigo_patrimonial = '{codigo}'"))[0][0]!;

        var prestado = await colaborador.PostAsJsonAsync("/api/prestamos", new { equipoId = await IdDe("INV-0002"), fechaPrestamo = Hoy, fechaDevolucion = EnDias(3) });
        var mantenimiento = await colaborador.PostAsJsonAsync("/api/prestamos", new { equipoId = await IdDe("INV-0005"), fechaPrestamo = Hoy, fechaDevolucion = EnDias(3) });
        var baja = await colaborador.PostAsJsonAsync("/api/prestamos", new { equipoId = await IdDe("INV-0006"), fechaPrestamo = Hoy, fechaDevolucion = EnDias(3) });
        var fechas = await colaborador.PostAsJsonAsync("/api/prestamos", new { equipoId = await IdDe("INV-0001"), fechaPrestamo = Hoy, fechaDevolucion = Hoy });

        Assert.Equal(["RN-01", "RN-02", "RN-03"], new[] { prestado, mantenimiento, baja }.Select(r => { Assert.Equal(HttpStatusCode.Conflict, r.StatusCode); return Leer(r).Result.GetProperty("codigo").GetString()!; }).ToArray());
        Assert.Equal(HttpStatusCode.BadRequest, fechas.StatusCode);
        Assert.Equal(MensajesValidacion.FechaDevolucionNoPosterior, (await Leer(fechas)).GetProperty("errors").GetProperty("fechaDevolucion")[0].GetString());
    }

    [FactBd]
    public async Task RF11_el_Colaborador_ve_solo_sus_prestamos_y_el_de_otro_es_404()
    {
        using var api = new ApiFactory();
        var ana = await api.UsuarioAsync(EntornoBd.Colaborador);
        var colaborador = await api.ClienteComoAsync(EntornoBd.Colaborador);
        var ajeno = (Guid)(await EntornoBd.ConsultarComoAdminAsync(
            $"SELECT id FROM prestamos WHERE usuario_id <> '{ana.Id}' LIMIT 1"))[0][0]!;

        var propios = await Leer(await colaborador.GetAsync($"/api/prestamos?tamano=100&usuarioId={Guid.NewGuid()}"));
        var delAjeno = await colaborador.GetAsync($"/api/prestamos/{ajeno}");

        Assert.Equal(await EntornoBd.ContarAsync($"SELECT count(*) FROM prestamos WHERE usuario_id = '{ana.Id}'"), propios.GetProperty("total").GetInt64());
        Assert.All(propios.GetProperty("elementos").EnumerateArray(), p => Assert.Equal(ana.Id, p.GetProperty("usuarioId").GetGuid()));
        Assert.Equal(HttpStatusCode.NotFound, delAjeno.StatusCode);
    }

    // ------------------------------------------------------------ escenarios 5 a 7: consultas y dashboard

    [FactBd]
    public async Task Escenario5_el_inventario_se_busca_filtra_y_pagina_y_el_Colaborador_lo_consulta()
    {
        using var api = new ApiFactory();
        var colaborador = await api.ClienteComoAsync(EntornoBd.Colaborador);

        var pagina = await Leer(await colaborador.GetAsync("/api/equipos?pagina=2&tamano=12"));
        var filtrado = await Leer(await colaborador.GetAsync("/api/equipos?estado=Prestado&categoria=Laptops"));
        var invalido = await colaborador.GetAsync("/api/equipos?estado=Perdido");

        // El total sale de contar la tabla, no de un número fijo: otras pruebas y los e2e pueden haber agregado equipos.
        var total = await EntornoBd.ContarAsync("SELECT count(*) FROM equipos");
        Assert.Equal((total, Math.Clamp(total - 12, 0, 12), 2), (pagina.GetProperty("total").GetInt64(), (long)pagina.GetProperty("elementos").GetArrayLength(), pagina.GetProperty("pagina").GetInt32()));
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM equipos WHERE estado = 'Prestado' AND categoria = 'Laptops'"), filtrado.GetProperty("total").GetInt64());
        Assert.Equal(HttpStatusCode.BadRequest, invalido.StatusCode);
    }

    [FactBd]
    public async Task Escenario5b_el_orden_y_los_rangos_se_validan_con_400_y_el_tamano_de_pagina_tiene_tope()
    {
        using var api = new ApiFactory();
        var responsable = await api.ClienteComoAsync(EntornoBd.Responsable);
        var admin = await api.ClienteComoAsync(EntornoBd.Administrador);

        var ordenInvalido = await responsable.GetAsync("/api/equipos?orden=precio");
        var direccionInvalida = await responsable.GetAsync("/api/equipos?orden=nombre&direccion=arriba");
        var rangoInvalido = await responsable.GetAsync("/api/prestamos?desde=2026-12-01&hasta=2026-01-01");
        var fechaMalEscrita = await responsable.GetAsync("/api/prestamos?desde=ayer");
        var movimientosRangoInvalido = await admin.GetAsync("/api/movimientos?desde=2026-12-01&hasta=2026-01-01");
        var tope = await Leer(await responsable.GetAsync("/api/equipos?tamano=100000"));
        var porNombre = await Leer(await responsable.GetAsync("/api/equipos?orden=nombre&direccion=desc&tamano=5"));

        Assert.Equal(
            [HttpStatusCode.BadRequest, HttpStatusCode.BadRequest, HttpStatusCode.BadRequest, HttpStatusCode.BadRequest, HttpStatusCode.BadRequest],
            new[] { ordenInvalido, direccionInvalida, rangoInvalido, fechaMalEscrita, movimientosRangoInvalido }.Select(r => r.StatusCode));
        Assert.Contains("orden", await ordenInvalido.Content.ReadAsStringAsync());
        Assert.Equal(100, tope.GetProperty("tamanoPagina").GetInt32());
        Assert.Equal(
            (await EntornoBd.ConsultarComoAdminAsync("SELECT codigo_patrimonial FROM equipos ORDER BY nombre DESC, id LIMIT 5")).Select(fila => (string)fila[0]!),
            porNombre.GetProperty("elementos").EnumerateArray().Select(elemento => elemento.GetProperty("codigoPatrimonial").GetString()!));
    }

    [FactBd]
    public async Task Escenario6_el_Responsable_consulta_los_prestamos_activos_con_los_vencidos_marcados()
    {
        using var api = new ApiFactory();

        var activos = await Leer(await (await api.ClienteComoAsync(EntornoBd.Responsable)).GetAsync("/api/prestamos/activos?tamano=100"));

        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM prestamos WHERE estado = 'Activo'"), activos.GetProperty("total").GetInt64());
        var vencidos = activos.GetProperty("elementos").EnumerateArray().Count(p => p.GetProperty("vencido").GetBoolean());
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM prestamos WHERE estado = 'Activo' AND fecha_devolucion < (now() AT TIME ZONE 'America/Lima')::date"), vencidos);
    }

    [FactBd]
    public async Task Escenario7_el_dashboard_devuelve_los_seis_indicadores_al_Administrador_y_403_al_Colaborador()
    {
        using var api = new ApiFactory();

        var admin = await (await api.ClienteComoAsync(EntornoBd.Administrador)).GetAsync("/api/reportes/dashboard");
        var colaborador = await (await api.ClienteComoAsync(EntornoBd.Colaborador)).GetAsync("/api/reportes/dashboard");

        Assert.Equal(HttpStatusCode.OK, admin.StatusCode);
        var cuerpo = await Leer(admin);
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM equipos"), cuerpo.GetProperty("totalEquipos").GetInt64());
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM equipos WHERE estado = 'Disponible'"), cuerpo.GetProperty("equiposDisponibles").GetInt64());
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM equipos WHERE estado = 'Prestado'"), cuerpo.GetProperty("equiposPrestados").GetInt64());
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM equipos WHERE estado = 'Mantenimiento'"), cuerpo.GetProperty("equiposEnMantenimiento").GetInt64());
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM prestamos WHERE estado IN ('Activo', 'Devuelto')"), cuerpo.GetProperty("totalPrestamos").GetInt64());
        Assert.False(string.IsNullOrEmpty(cuerpo.GetProperty("areaMayorUso").GetString()));
        Assert.Equal(HttpStatusCode.Forbidden, colaborador.StatusCode);
    }

    [FactBd]
    public async Task RF17_el_historial_de_movimientos_lo_ve_el_Administrador_con_paginacion()
    {
        using var api = new ApiFactory();
        var equipoId = (await Leer(await (await api.ClienteComoAsync(EntornoBd.Responsable))
            .PostAsJsonAsync("/api/equipos", EquipoNuevo(LimpiezaBd.CodigoUnico())))).GetProperty("id").GetGuid();

        var movimientos = await Leer(await (await api.ClienteComoAsync(EntornoBd.Administrador)).GetAsync("/api/movimientos?entidad=Equipo&tamano=100"));

        Assert.All(movimientos.GetProperty("elementos").EnumerateArray(), m => Assert.Equal("Equipo", m.GetProperty("entidad").GetString()));
        Assert.Contains(movimientos.GetProperty("elementos").EnumerateArray(), m => m.GetProperty("entidadId").GetGuid() == equipoId && m.GetProperty("accion").GetString() == "Registrar");
    }

    // ------------------------------------------------------------ S-31: el Responsable registra a nombre de un colaborador

    [FactBd]
    public async Task S31_el_Responsable_registra_un_prestamo_directo_que_queda_Activo_con_el_como_aprobador()
    {
        using var api = new ApiFactory();
        var responsable = await api.ClienteComoAsync(EntornoBd.Responsable);
        var ana = await api.UsuarioAsync(EntornoBd.Colaborador);
        var equipoId = (await Leer(await responsable.PostAsJsonAsync("/api/equipos", EquipoNuevo(LimpiezaBd.CodigoUnico())))).GetProperty("id").GetGuid();

        var respuesta = await responsable.PostAsJsonAsync("/api/prestamos/directo", new { usuarioId = ana.Id, equipoId, fechaPrestamo = Hoy, fechaDevolucion = EnDias(4) });

        Assert.Equal(HttpStatusCode.Created, respuesta.StatusCode);
        var cuerpo = await Leer(respuesta);
        Assert.Equal(("Activo", ana.Id, (await api.UsuarioAsync(EntornoBd.Responsable)).Id),
            (cuerpo.GetProperty("estado").GetString(), cuerpo.GetProperty("usuarioId").GetGuid(), cuerpo.GetProperty("aprobadoPorId").GetGuid()));
        Assert.Equal("Prestado", await DatosTst.EstadoDeEquipoAsync(equipoId));
    }

    [FactBd]
    public async Task S31_las_reglas_RN01_a_RN04_y_los_datos_incorrectos_se_responden_con_su_codigo()
    {
        using var api = new ApiFactory();
        var responsable = await api.ClienteComoAsync(EntornoBd.Responsable);
        var ana = await api.UsuarioAsync(EntornoBd.Colaborador);
        async Task<Guid> IdDe(string codigo) => (Guid)(await EntornoBd.ConsultarComoAdminAsync($"SELECT id FROM equipos WHERE codigo_patrimonial = '{codigo}'"))[0][0]!;
        async Task<HttpResponseMessage> Directo(Guid usuarioId, Guid equipoId, string devolucion) =>
            await responsable.PostAsJsonAsync("/api/prestamos/directo", new { usuarioId, equipoId, fechaPrestamo = Hoy, fechaDevolucion = devolucion });

        var prestado = await Directo(ana.Id, await IdDe("INV-0002"), EnDias(3));
        var mantenimiento = await Directo(ana.Id, await IdDe("INV-0005"), EnDias(3));
        var baja = await Directo(ana.Id, await IdDe("INV-0006"), EnDias(3));
        var fechas = await Directo(ana.Id, await IdDe("INV-0001"), Hoy);
        var deshabilitado = await Directo((await api.UsuarioAsync(EntornoBd.Deshabilitado)).Id, await IdDe("INV-0001"), EnDias(3));
        var noEsColaborador = await Directo((await api.UsuarioAsync(EntornoBd.Responsable)).Id, await IdDe("INV-0001"), EnDias(3));

        foreach (var (respuesta, codigo) in new[] { (prestado, "RN-01"), (mantenimiento, "RN-02"), (baja, "RN-03") })
        {
            Assert.Equal(HttpStatusCode.Conflict, respuesta.StatusCode);
            Assert.Equal(codigo, (await Leer(respuesta)).GetProperty("codigo").GetString());
        }
        Assert.Equal(MensajesValidacion.FechaDevolucionNoPosterior, (await Leer(fechas)).GetProperty("errors").GetProperty("fechaDevolucion")[0].GetString());
        Assert.Equal(MensajesValidacion.ColaboradorNoEncontrado, (await Leer(deshabilitado)).GetProperty("errors").GetProperty("usuarioId")[0].GetString());
        Assert.Equal(HttpStatusCode.BadRequest, noEsColaborador.StatusCode);
    }

    [FactBd]
    public async Task S31_el_Responsable_busca_colaboradores_y_el_Administrador_no_puede()
    {
        using var api = new ApiFactory();

        var lista = await Leer(await (await api.ClienteComoAsync(EntornoBd.Responsable)).GetAsync("/api/colaboradores?texto=torres"));
        var prohibido = await (await api.ClienteComoAsync(EntornoBd.Administrador)).GetAsync("/api/colaboradores");

        Assert.Equal(EntornoBd.Colaborador, Assert.Single(lista.EnumerateArray().ToList()).GetProperty("correo").GetString());
        Assert.Equal(HttpStatusCode.Forbidden, prohibido.StatusCode);
    }
}

internal static class ExtensionesDeHttp
{
    public static Task<HttpResponseMessage> PatchAsJsonAsync<T>(this HttpClient cliente, string ruta, T valor) =>
        cliente.PatchAsync(ruta, JsonContent.Create(valor));
}
