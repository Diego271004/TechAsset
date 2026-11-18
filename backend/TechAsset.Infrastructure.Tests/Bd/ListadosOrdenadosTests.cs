using Microsoft.Extensions.DependencyInjection;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Enums;

namespace TechAsset.Infrastructure.Tests.Bd;

/// <summary>
/// Orden, marca y texto de los listados (Fase 6). Cada resultado se compara contra SQL escrito aparte, ejecutado
/// directamente en la base: el servicio y el SQL no comparten código. Las expectativas se calculan en el momento, así
/// no dependen de cuántas filas hayan dejado otras pruebas.
/// </summary>
[Collection(ColeccionBd.Nombre)]
public class ListadosOrdenadosTests : IAsyncLifetime
{
    private static readonly Actor Administrador = new(Guid.NewGuid(), RolUsuario.Administrador);
    private static readonly Actor Responsable = new(Guid.NewGuid(), RolUsuario.ResponsableTecnologia);

    private readonly ServiceProvider _servicios = EntornoBd.Disponible ? EntornoBd.CrearServicios() : new ServiceCollection().BuildServiceProvider();

    public Task InitializeAsync() => EntornoBd.Disponible ? LimpiezaBd.LimpiarAsync() : Task.CompletedTask;

    public async Task DisposeAsync()
    {
        if (EntornoBd.Disponible)
        {
            await LimpiezaBd.LimpiarAsync();
        }
        await _servicios.DisposeAsync();
    }

    private async Task<T> Consultar<T>(Func<IConsultaService, Task<ResultadoOperacion<T>>> consulta)
    {
        using var alcance = _servicios.CreateScope();
        var resultado = await consulta(alcance.ServiceProvider.GetRequiredService<IConsultaService>());
        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
        return resultado.Valor!;
    }

    private static async Task<List<string>> Columna(string sql) =>
        (await EntornoBd.ConsultarComoAdminAsync(sql)).Select(fila => (string)fila[0]!).ToList();

    [FactBd]
    public async Task Equipos_filtra_por_marca_con_el_mismo_conteo_que_el_SQL()
    {
        var resultado = await Consultar(s => s.ListarEquiposAsync(new FiltroEquipos(null, null, null, 1, 100, Marca: "dell"), CancellationToken.None));

        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM equipos WHERE marca ILIKE '%dell%'"), resultado.Total);
        Assert.All(resultado.Elementos, equipo => Assert.Contains("dell", equipo.Marca, StringComparison.OrdinalIgnoreCase));
    }

    [FactBd]
    public async Task Equipos_ordena_por_nombre_descendente_igual_que_el_SQL()
    {
        var resultado = await Consultar(s => s.ListarEquiposAsync(
            new FiltroEquipos(null, null, null, 1, 10, Orden: "nombre", Direccion: "desc"), CancellationToken.None));

        var esperado = await Columna("SELECT codigo_patrimonial FROM equipos ORDER BY nombre DESC, id LIMIT 10");
        Assert.Equal(esperado, resultado.Elementos.Select(equipo => equipo.CodigoPatrimonial).ToList());
    }

    [FactBd]
    public async Task Equipos_ordena_por_categoria_y_por_estado_igual_que_el_SQL()
    {
        var porCategoria = await Consultar(s => s.ListarEquiposAsync(new FiltroEquipos(null, null, null, 1, 10, Orden: "categoria"), CancellationToken.None));
        var porEstado = await Consultar(s => s.ListarEquiposAsync(new FiltroEquipos(null, null, null, 1, 10, Orden: "estado", Direccion: "desc"), CancellationToken.None));

        Assert.Equal(
            await Columna("SELECT codigo_patrimonial FROM equipos ORDER BY categoria, id LIMIT 10"),
            porCategoria.Elementos.Select(equipo => equipo.CodigoPatrimonial).ToList());
        Assert.Equal(
            await Columna("SELECT codigo_patrimonial FROM equipos ORDER BY estado DESC, id LIMIT 10"),
            porEstado.Elementos.Select(equipo => equipo.CodigoPatrimonial).ToList());
    }

    [FactBd]
    public async Task Usuarios_ordena_por_correo_igual_que_el_SQL()
    {
        var resultado = await Consultar(s => s.ListarUsuariosAsync(
            new FiltroUsuarios(null, null, null, null, 1, 50, Orden: "correo"), Administrador, CancellationToken.None));

        var esperado = await Columna("SELECT correo FROM usuarios ORDER BY correo, id LIMIT 50");
        Assert.Equal(esperado, resultado.Elementos.Select(usuario => usuario.Correo).ToList());
    }

    [FactBd]
    public async Task Prestamos_busca_por_texto_en_equipo_y_persona_con_el_mismo_conteo_que_el_SQL()
    {
        const string texto = "torres";
        var resultado = await Consultar(s => s.ListarPrestamosAsync(
            new FiltroPrestamos(null, null, null, null, null, false, 1, 100, Texto: texto), Responsable, CancellationToken.None));

        var esperado = await EntornoBd.ContarAsync(
            "SELECT count(*) FROM prestamos p JOIN equipos e ON e.id = p.equipo_id JOIN usuarios u ON u.id = p.usuario_id " +
            "WHERE e.codigo_patrimonial ILIKE '%torres%' OR e.nombre ILIKE '%torres%' OR (u.nombres || ' ' || u.apellidos) ILIKE '%torres%'");
        Assert.True(esperado > 0, "los datos de prueba deben tener préstamos de Ana Torres");
        Assert.Equal(esperado, resultado.Total);
    }

    [FactBd]
    public async Task Prestamos_filtra_por_rango_de_fechas_igual_que_el_SQL()
    {
        var desde = new DateOnly(2026, 11, 1);
        var hasta = new DateOnly(2026, 11, 30);
        var resultado = await Consultar(s => s.ListarPrestamosAsync(
            new FiltroPrestamos(null, null, null, desde, hasta, false, 1, 100), Responsable, CancellationToken.None));

        Assert.Equal(
            await EntornoBd.ContarAsync("SELECT count(*) FROM prestamos WHERE fecha_prestamo BETWEEN DATE '2026-11-01' AND DATE '2026-11-30'"),
            resultado.Total);
    }

    [FactBd]
    public async Task Prestamos_ordena_por_persona_y_por_equipo_igual_que_el_SQL()
    {
        var porPersona = await Consultar(s => s.ListarPrestamosAsync(
            new FiltroPrestamos(null, null, null, null, null, false, 1, 100, Orden: "persona"), Responsable, CancellationToken.None));
        var porEquipo = await Consultar(s => s.ListarPrestamosAsync(
            new FiltroPrestamos(null, null, null, null, null, false, 1, 100, Orden: "equipo", Direccion: "desc"), Responsable, CancellationToken.None));

        Assert.Equal(
            await Columna("SELECT p.id::text FROM prestamos p JOIN usuarios u ON u.id = p.usuario_id ORDER BY u.nombres || ' ' || u.apellidos, p.id LIMIT 100"),
            porPersona.Elementos.Select(prestamo => prestamo.Id.ToString()).ToList());
        Assert.Equal(
            await Columna("SELECT p.id::text FROM prestamos p JOIN equipos e ON e.id = p.equipo_id ORDER BY e.codigo_patrimonial DESC, p.id LIMIT 100"),
            porEquipo.Elementos.Select(prestamo => prestamo.Id.ToString()).ToList());
    }

    [FactBd]
    public async Task Prestamos_activos_sin_orden_pedido_van_por_vencimiento_y_el_historial_por_fecha_reciente()
    {
        var activos = await Consultar(s => s.ListarPrestamosAsync(
            new FiltroPrestamos("Activo", null, null, null, null, false, 1, 100), Responsable, CancellationToken.None));
        var historial = await Consultar(s => s.ListarPrestamosAsync(
            new FiltroPrestamos(null, null, null, null, null, false, 1, 100), Responsable, CancellationToken.None));

        Assert.Equal(
            await Columna("SELECT id::text FROM prestamos WHERE estado = 'Activo' ORDER BY fecha_devolucion, id LIMIT 100"),
            activos.Elementos.Select(prestamo => prestamo.Id.ToString()).ToList());
        Assert.Equal(
            await Columna("SELECT id::text FROM prestamos ORDER BY fecha_prestamo DESC, id LIMIT 100"),
            historial.Elementos.Select(prestamo => prestamo.Id.ToString()).ToList());
    }

    [FactBd]
    public async Task Movimientos_ordena_por_actor_y_por_fecha_ascendente_igual_que_el_SQL()
    {
        // Los datos de prueba no traen movimientos: se generan con un flujo real (registrar, solicitar y aprobar).
        var responsable = await EntornoBd.UsuarioSembradoAsync(_servicios, EntornoBd.Responsable);
        var equipo = await DatosTst.EquipoAsync(_servicios);
        var solicitud = await DatosTst.SolicitudAsync(_servicios, equipo, await DatosTst.UsuarioAsync(_servicios));
        using (var alcance = _servicios.CreateScope())
        {
            await alcance.ServiceProvider.GetRequiredService<IPrestamoService>()
                .AprobarAsync(solicitud.Id, EntornoBd.ComoActor(responsable), CancellationToken.None);
        }
        Assert.True(await EntornoBd.ContarAsync("SELECT count(*) FROM movimientos") >= 2, "el flujo debe dejar movimientos en el historial");

        var porActor = await Consultar(s => s.ListarMovimientosAsync(
            new FiltroMovimientos(null, null, null, null, 1, 100, Orden: "actor"), Administrador, CancellationToken.None));
        var antiguos = await Consultar(s => s.ListarMovimientosAsync(
            new FiltroMovimientos(null, null, null, null, 1, 100, Orden: "fecha", Direccion: "asc"), Administrador, CancellationToken.None));

        Assert.Equal(
            await Columna("SELECT m.id::text FROM movimientos m JOIN usuarios u ON u.id = m.actor_id ORDER BY u.nombres || ' ' || u.apellidos, m.id LIMIT 100"),
            porActor.Elementos.Select(movimiento => movimiento.Id.ToString()).ToList());
        Assert.Equal(
            await Columna("SELECT id::text FROM movimientos ORDER BY fecha_hora, id LIMIT 100"),
            antiguos.Elementos.Select(movimiento => movimiento.Id.ToString()).ToList());
    }

    [FactBd]
    public async Task Movimientos_busca_por_texto_en_accion_actor_y_detalle_con_el_mismo_conteo_que_el_SQL()
    {
        var responsable = await EntornoBd.UsuarioSembradoAsync(_servicios, EntornoBd.Responsable);
        var equipo = await DatosTst.EquipoAsync(_servicios);
        var solicitud = await DatosTst.SolicitudAsync(_servicios, equipo, await DatosTst.UsuarioAsync(_servicios));
        using (var alcance = _servicios.CreateScope())
        {
            await alcance.ServiceProvider.GetRequiredService<IPrestamoService>()
                .AprobarAsync(solicitud.Id, EntornoBd.ComoActor(responsable), CancellationToken.None);
        }

        var porAccion = await Consultar(s => s.ListarMovimientosAsync(
            new FiltroMovimientos(null, null, null, null, 1, 100, Texto: "aprobar"), Administrador, CancellationToken.None));
        var porCodigo = await Consultar(s => s.ListarMovimientosAsync(
            new FiltroMovimientos(null, null, null, null, 1, 100, Texto: equipo.CodigoPatrimonial), Administrador, CancellationToken.None));

        Assert.Equal(
            await EntornoBd.ContarAsync(
                "SELECT count(*) FROM movimientos m JOIN usuarios u ON u.id = m.actor_id " +
                "WHERE m.accion ILIKE '%aprobar%' OR (u.nombres || ' ' || u.apellidos) ILIKE '%aprobar%' OR m.detalle ILIKE '%aprobar%'"),
            porAccion.Total);
        Assert.True(porCodigo.Total >= 2, "el código del equipo aparece en el detalle de sus movimientos");
        Assert.Equal(
            await EntornoBd.ContarAsync(
                $"SELECT count(*) FROM movimientos m JOIN usuarios u ON u.id = m.actor_id WHERE m.accion ILIKE '%{equipo.CodigoPatrimonial}%' OR (u.nombres || ' ' || u.apellidos) ILIKE '%{equipo.CodigoPatrimonial}%' OR m.detalle ILIKE '%{equipo.CodigoPatrimonial}%'"),
            porCodigo.Total);
    }
}
