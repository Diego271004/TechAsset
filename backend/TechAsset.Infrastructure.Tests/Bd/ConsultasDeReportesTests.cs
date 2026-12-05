using Microsoft.Extensions.DependencyInjection;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Enums;

namespace TechAsset.Infrastructure.Tests.Bd;

/// <summary>
/// Cada número de un reporte se compara contra una consulta SQL escrita aparte, ejecutada directamente en la base
/// (el servicio y el SQL no comparten código). «Uso» y «total de préstamos» cuentan solo Activo y Devuelto (S-20).
/// </summary>
[Collection(ColeccionBd.Nombre)]
public class ConsultasDeReportesTests : IAsyncLifetime
{
    private static readonly Actor Administrador = new(Guid.NewGuid(), RolUsuario.Administrador);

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

    [FactBd]
    public async Task Los_seis_indicadores_del_dashboard_coinciden_con_una_consulta_SQL_directa()
    {
        var dashboard = await Consultar(servicio => servicio.ObtenerDashboardAsync(Administrador, CancellationToken.None));

        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM equipos"), dashboard.TotalEquipos);
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM equipos WHERE estado = 'Disponible'"), dashboard.EquiposDisponibles);
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM equipos WHERE estado = 'Prestado'"), dashboard.EquiposPrestados);
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM equipos WHERE estado = 'Mantenimiento'"), dashboard.EquiposEnMantenimiento);
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM prestamos WHERE estado IN ('Activo', 'Devuelto')"), dashboard.TotalPrestamos);

        var area = (await EntornoBd.ConsultarComoAdminAsync(
            """
            SELECT u.area, count(*) AS total FROM prestamos p JOIN usuarios u ON u.id = p.usuario_id
            WHERE p.estado IN ('Activo', 'Devuelto') GROUP BY u.area ORDER BY total DESC, u.area LIMIT 1
            """))[0];
        Assert.Equal(((string)area[0]!, Convert.ToInt32(area[1])), (dashboard.AreaMayorUso, dashboard.PrestamosAreaMayorUso));
    }

    [FactBd]
    public async Task Pendiente_y_Rechazado_no_cuentan_en_el_total_de_prestamos()
    {
        var dashboard = await Consultar(servicio => servicio.ObtenerDashboardAsync(Administrador, CancellationToken.None));
        var todos = await EntornoBd.ContarAsync("SELECT count(*) FROM prestamos");
        var noEfectivos = await EntornoBd.ContarAsync("SELECT count(*) FROM prestamos WHERE estado IN ('Pendiente', 'Rechazado')");

        Assert.True(noEfectivos > 0);
        Assert.Equal(todos - noEfectivos, dashboard.TotalPrestamos);
    }

    [FactBd]
    public async Task Equipos_por_estado_trae_los_cuatro_estados_con_el_conteo_de_la_base()
    {
        var filas = await Consultar(servicio => servicio.EquiposPorEstadoAsync(Administrador, CancellationToken.None));

        Assert.Equal(["Disponible", "Prestado", "Mantenimiento", "Baja"], filas.Select(fila => fila.Estado).ToArray());
        foreach (var fila in filas)
        {
            Assert.Equal(await EntornoBd.ContarAsync($"SELECT count(*) FROM equipos WHERE estado = '{fila.Estado}'"), fila.Total);
        }
    }

    [FactBd]
    public async Task Mas_utilizados_cuenta_Activo_y_Devuelto_y_ordena_de_mayor_a_menor()
    {
        var filas = await Consultar(servicio => servicio.EquiposMasUtilizadosAsync(5, Administrador, CancellationToken.None));
        var esperado = await EntornoBd.ConsultarComoAdminAsync(
            """
            SELECT e.codigo_patrimonial, count(*) AS total FROM prestamos p JOIN equipos e ON e.id = p.equipo_id
            WHERE p.estado IN ('Activo', 'Devuelto') GROUP BY e.codigo_patrimonial ORDER BY total DESC, e.codigo_patrimonial LIMIT 5
            """);

        Assert.Equal(esperado.Select(f => ((string)f[0]!, Convert.ToInt32(f[1]))), filas.Select(f => (f.CodigoPatrimonial, f.TotalPrestamos)));
        Assert.Equal("INV-0001", filas[0].CodigoPatrimonial); // el equipo con más devoluciones en los datos de prueba
        Assert.Equal(filas.OrderByDescending(f => f.TotalPrestamos).Select(f => f.TotalPrestamos), filas.Select(f => f.TotalPrestamos));
    }

    [FactBd]
    public async Task Prestamos_por_area_coincide_con_la_agrupacion_directa()
    {
        var filas = await Consultar(servicio => servicio.PrestamosPorAreaAsync(Administrador, CancellationToken.None));
        var esperado = await EntornoBd.ConsultarComoAdminAsync(
            """
            SELECT u.area, count(*) AS total FROM prestamos p JOIN usuarios u ON u.id = p.usuario_id
            WHERE p.estado IN ('Activo', 'Devuelto') GROUP BY u.area ORDER BY total DESC, u.area
            """);

        Assert.Equal(esperado.Select(f => ((string)f[0]!, Convert.ToInt32(f[1]))), filas.Select(f => (f.Area, f.TotalPrestamos)));
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM prestamos WHERE estado IN ('Activo', 'Devuelto')"), filas.Sum(f => f.TotalPrestamos));
    }

    [FactBd]
    public async Task El_listado_de_equipos_filtra_busca_y_pagina_en_el_servidor()
    {
        var pagina1 = await Consultar(s => s.ListarEquiposAsync(new FiltroEquipos(null, null, null, 1, 10), CancellationToken.None));
        var pagina2 = await Consultar(s => s.ListarEquiposAsync(new FiltroEquipos(null, null, null, 2, 10), CancellationToken.None));
        var prestados = await Consultar(s => s.ListarEquiposAsync(new FiltroEquipos(null, "Prestado", null, 1, 100), CancellationToken.None));
        var laptopsDell = await Consultar(s => s.ListarEquiposAsync(new FiltroEquipos("dell", null, "Laptops", 1, 100), CancellationToken.None));
        var porCodigo = await Consultar(s => s.ListarEquiposAsync(new FiltroEquipos("inv-0013", null, null, 1, 10), CancellationToken.None));

        // El total sale de contar la tabla, no de un número fijo: otras pruebas y los e2e pueden haber agregado equipos.
        var total = await EntornoBd.ContarAsync("SELECT count(*) FROM equipos");
        Assert.Equal((total, Math.Min(10, total), Math.Clamp(total - 10, 0, 10)), (pagina1.Total, (long)pagina1.Elementos.Count, (long)pagina2.Elementos.Count));
        Assert.Empty(pagina1.Elementos.Select(e => e.Id).Intersect(pagina2.Elementos.Select(e => e.Id)));
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM equipos WHERE estado = 'Prestado'"), prestados.Total);
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM equipos WHERE categoria = 'Laptops' AND marca ILIKE '%dell%'"), laptopsDell.Total);
        Assert.All(laptopsDell.Elementos, e => Assert.Equal("Laptops", e.Categoria));
        Assert.Equal("INV-0013", Assert.Single(porCodigo.Elementos).CodigoPatrimonial);
    }

    [FactBd]
    public async Task La_busqueda_trata_los_comodines_como_texto_literal()
    {
        var porcentaje = await Consultar(s => s.ListarEquiposAsync(new FiltroEquipos("%", null, null, 1, 10), CancellationToken.None));
        var guion = await Consultar(s => s.ListarEquiposAsync(new FiltroEquipos("_", null, null, 1, 10), CancellationToken.None));

        Assert.Equal(0, porcentaje.Total);
        Assert.Equal(0, guion.Total);
    }

    [FactBd]
    public async Task El_listado_de_usuarios_filtra_por_rol_estado_y_texto()
    {
        var colaboradores = await Consultar(s => s.ListarUsuariosAsync(new FiltroUsuarios(null, "Colaborador", null, null, 1, 50), Administrador, CancellationToken.None));
        var deshabilitados = await Consultar(s => s.ListarUsuariosAsync(new FiltroUsuarios(null, null, false, null, 1, 50), Administrador, CancellationToken.None));
        var porTexto = await Consultar(s => s.ListarUsuariosAsync(new FiltroUsuarios("rojas", null, null, null, 1, 50), Administrador, CancellationToken.None));

        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM usuarios WHERE rol = 'Colaborador'"), colaboradores.Total);
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM usuarios WHERE NOT estado"), deshabilitados.Total);
        Assert.Equal("carla.rojas@innovatech.com.pe", Assert.Single(porTexto.Elementos).Correo);
        Assert.All(colaboradores.Elementos, u => Assert.Equal("Colaborador", u.Rol));
    }

    [FactBd]
    public async Task El_historial_de_prestamos_del_colaborador_solo_trae_los_suyos_ordenados_del_mas_reciente_al_mas_antiguo()
    {
        var ana = await EntornoBd.UsuarioSembradoAsync(_servicios, EntornoBd.Colaborador);

        var propios = await Consultar(s => s.ListarPrestamosAsync(
            new FiltroPrestamos(null, null, Guid.NewGuid(), null, null, false, 1, 100), EntornoBd.ComoActor(ana), CancellationToken.None));

        Assert.Equal(await EntornoBd.ContarAsync($"SELECT count(*) FROM prestamos WHERE usuario_id = '{ana.Id}'"), propios.Total);
        Assert.All(propios.Elementos, p => Assert.Equal(ana.Id, p.UsuarioId));
        Assert.Equal(propios.Elementos.OrderByDescending(p => p.FechaPrestamo).Select(p => p.FechaPrestamo), propios.Elementos.Select(p => p.FechaPrestamo));
    }

    [FactBd]
    public async Task Los_movimientos_se_filtran_por_entidad_y_por_actor()
    {
        var responsable = await EntornoBd.UsuarioSembradoAsync(_servicios, EntornoBd.Responsable);
        var equipo = await DatosTst.EquipoAsync(_servicios);
        var solicitud = await DatosTst.SolicitudAsync(_servicios, equipo, await DatosTst.UsuarioAsync(_servicios));
        using (var alcance = _servicios.CreateScope())
        {
            await alcance.ServiceProvider.GetRequiredService<IPrestamoService>()
                .AprobarAsync(solicitud.Id, EntornoBd.ComoActor(responsable), CancellationToken.None);
        }

        var delActor = await Consultar(s => s.ListarMovimientosAsync(new FiltroMovimientos(null, responsable.Id, null, null, 1, 100), Administrador, CancellationToken.None));
        var deEquipos = await Consultar(s => s.ListarMovimientosAsync(new FiltroMovimientos("Equipo", null, null, null, 1, 100), Administrador, CancellationToken.None));

        Assert.Equal(await EntornoBd.ContarAsync($"SELECT count(*) FROM movimientos WHERE actor_id = '{responsable.Id}'"), delActor.Total);
        Assert.Contains(delActor.Elementos, m => m is { Accion: "Aprobar", EstadoAnterior: "Pendiente", EstadoNuevo: "Activo" });
        Assert.All(deEquipos.Elementos, m => Assert.Equal("Equipo", m.Entidad));
        Assert.Equal(delActor.Elementos.OrderByDescending(m => m.FechaHora).Select(m => m.Id), delActor.Elementos.Select(m => m.Id));
    }

    [FactBd]
    public async Task El_filtro_de_movimientos_por_fecha_usa_el_dia_de_Lima_y_acepta_la_fecha_maxima()
    {
        await DatosTst.SolicitudAsync(_servicios, await DatosTst.EquipoAsync(_servicios), await DatosTst.UsuarioAsync(_servicios));
        var hoy = _servicios.GetRequiredService<IReloj>().Hoy;

        var deHoy = await Consultar(s => s.ListarMovimientosAsync(new FiltroMovimientos(null, null, hoy, hoy, 1, 100), Administrador, CancellationToken.None));
        var hastaElFinal = await Consultar(s => s.ListarMovimientosAsync(new FiltroMovimientos(null, null, null, DateOnly.MaxValue, 1, 1), Administrador, CancellationToken.None));

        Assert.Equal(await EntornoBd.ContarAsync(
            $"SELECT count(*) FROM movimientos WHERE (fecha_hora AT TIME ZONE 'America/Lima')::date = DATE '{hoy:yyyy-MM-dd}'"), deHoy.Total);
        Assert.Equal(await EntornoBd.ContarAsync("SELECT count(*) FROM movimientos"), hastaElFinal.Total);
    }
}
