using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;
using TechAsset.Infrastructure.Persistence;

namespace TechAsset.Infrastructure.Tests.Bd;

/// <summary>El ciclo completo del préstamo con el sistema real y la base real: servicios, repositorios, transacción y triggers.</summary>
[Collection(ColeccionBd.Nombre)]
public class FlujoDePrestamoBdTests : IAsyncLifetime
{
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

    private async Task<T> Con<T>(Func<IServiceProvider, Task<T>> accion)
    {
        using var alcance = _servicios.CreateScope();
        return await accion(alcance.ServiceProvider);
    }

    private async Task<Actor> ActorAsync(string correo) => EntornoBd.ComoActor(await EntornoBd.UsuarioSembradoAsync(_servicios, correo));

    [FactBd]
    public async Task Escenario_solicitar_aprobar_y_devolver_deja_cada_tabla_en_su_estado_y_el_historial_completo()
    {
        var equipo = await DatosTst.EquipoAsync(_servicios);
        var colaborador = await DatosTst.UsuarioAsync(_servicios);
        var actorColaborador = EntornoBd.ComoActor(colaborador);
        var responsable = await ActorAsync(EntornoBd.Responsable);
        var reloj = _servicios.GetRequiredService<IReloj>();

        var solicitud = await Con(sp => sp.GetRequiredService<IPrestamoService>().SolicitarAsync(
            new SolicitarPrestamoDto(equipo.Id, reloj.Hoy, reloj.Hoy.AddDays(5)), actorColaborador, CancellationToken.None));
        Assert.Equal(EstadoOperacion.Exitoso, solicitud.Estado);
        var id = solicitud.Valor!.Id;
        Assert.Equal(("Pendiente", "Disponible"), (await DatosTst.EstadoDePrestamoAsync(id), await DatosTst.EstadoDeEquipoAsync(equipo.Id)));

        var aprobado = await Con(sp => sp.GetRequiredService<IPrestamoService>().AprobarAsync(id, responsable, CancellationToken.None));
        Assert.Equal(EstadoOperacion.Exitoso, aprobado.Estado);
        Assert.Equal(responsable.Id, aprobado.Valor!.AprobadoPorId);
        Assert.Equal(("Activo", "Prestado"), (await DatosTst.EstadoDePrestamoAsync(id), await DatosTst.EstadoDeEquipoAsync(equipo.Id)));

        var devuelto = await Con(sp => sp.GetRequiredService<IPrestamoService>().DevolverAsync(
            id, new DevolverPrestamoDto(null, "Devuelto con cargador."), responsable, CancellationToken.None));
        Assert.Equal(EstadoOperacion.Exitoso, devuelto.Estado);
        Assert.Equal(("Devuelto", "Disponible"), (await DatosTst.EstadoDePrestamoAsync(id), await DatosTst.EstadoDeEquipoAsync(equipo.Id)));
        Assert.Equal(reloj.Hoy, devuelto.Valor!.FechaDevolucionReal);

        // RF-17: cada paso dejó su movimiento (préstamo: Solicitar, Aprobar, Devolver; equipo: Prestar, Liberar).
        var acciones = (await EntornoBd.ConsultarComoAdminAsync(
                $"SELECT entidad || ':' || accion FROM movimientos WHERE entidad_id IN ('{id}', '{equipo.Id}') ORDER BY fecha_hora, accion"))
            .Select(fila => (string)fila[0]!).Order().ToArray();
        Assert.Equal(["Equipo:Liberar", "Equipo:Prestar", "Prestamo:Aprobar", "Prestamo:Devolver", "Prestamo:Solicitar"], acciones);
    }

    [FactBd]
    public async Task Aprobar_es_atomico_si_algo_falla_no_cambia_ni_el_prestamo_ni_el_equipo_ni_el_historial()
    {
        var equipo = await DatosTst.EquipoAsync(_servicios);
        var solicitud = await DatosTst.SolicitudAsync(_servicios, equipo, await DatosTst.UsuarioAsync(_servicios));
        var inexistente = new Actor(Guid.NewGuid(), RolUsuario.ResponsableTecnologia); // aprobado_por y actor_id violan su clave foránea

        await Assert.ThrowsAsync<DbUpdateException>(() => Con(sp =>
            sp.GetRequiredService<IPrestamoService>().AprobarAsync(solicitud.Id, inexistente, CancellationToken.None)));

        Assert.Equal(("Pendiente", "Disponible"), (await DatosTst.EstadoDePrestamoAsync(solicitud.Id), await DatosTst.EstadoDeEquipoAsync(equipo.Id)));
        Assert.Equal(0, await DatosTst.MovimientosDeAsync(solicitud.Id));
        Assert.Equal(0, await DatosTst.MovimientosDeAsync(equipo.Id));
    }

    [FactBd]
    public async Task RN01_la_base_rechaza_el_segundo_Activo_aunque_se_salte_la_comprobacion_previa()
    {
        var equipo = await DatosTst.EquipoAsync(_servicios);
        var primera = await DatosTst.SolicitudAsync(_servicios, equipo, await DatosTst.UsuarioAsync(_servicios));
        var segunda = await DatosTst.SolicitudAsync(_servicios, equipo, await DatosTst.UsuarioAsync(_servicios));
        var responsable = await EntornoBd.UsuarioSembradoAsync(_servicios, EntornoBd.Responsable);

        await Con(async sp =>
        {
            var prestamo = (await sp.GetRequiredService<IPrestamoRepository>().ObtenerPorIdAsync(primera.Id, CancellationToken.None))!;
            var equipoCargado = (await sp.GetRequiredService<IEquipoRepository>().ObtenerPorIdAsync(equipo.Id, CancellationToken.None))!;
            prestamo.Aprobar(responsable.Id, equipoCargado);
            await sp.GetRequiredService<IUnidadDeTrabajo>().GuardarAsync(CancellationToken.None);
            return 0;
        });

        // La segunda aprobación se arma con un equipo «Disponible» desactualizado y sin guardar el equipo: solo el préstamo viaja a la base.
        var error = await Assert.ThrowsAsync<ReglaDeNegocioException>(() => Con(async sp =>
        {
            var prestamo = (await sp.GetRequiredService<IPrestamoRepository>().ObtenerPorIdAsync(segunda.Id, CancellationToken.None))!;
            var equipoViejo = Equipo.Registrar(equipo.CodigoPatrimonial, "Copia", "Laptops", "Dell");
            typeof(Equipo).GetProperty(nameof(Equipo.Id))!.SetValue(equipoViejo, equipo.Id);
            prestamo.Aprobar(responsable.Id, equipoViejo);
            await sp.GetRequiredService<IUnidadDeTrabajo>().GuardarAsync(CancellationToken.None);
            return 0;
        }));

        Assert.Equal((CodigosRegla.Rn01, MensajesValidacion.EquipoYaPrestado), (error.Codigo, error.Message));
        Assert.Equal(1, await EntornoBd.ContarAsync($"SELECT count(*) FROM prestamos WHERE equipo_id = '{equipo.Id}' AND estado = 'Activo'"));
        Assert.Equal("Pendiente", await DatosTst.EstadoDePrestamoAsync(segunda.Id));
    }

    [TheoryBd]
    [InlineData("Mantenimiento", CodigosRegla.Rn02)]
    [InlineData("Baja", CodigosRegla.Rn03)]
    public async Task RN02_y_RN03_el_trigger_rechaza_activar_un_prestamo_sobre_un_equipo_no_prestable(string estado, string codigo)
    {
        var equipo = await DatosTst.EquipoAsync(_servicios);
        var solicitud = await DatosTst.SolicitudAsync(_servicios, equipo, await DatosTst.UsuarioAsync(_servicios));
        var responsable = await EntornoBd.UsuarioSembradoAsync(_servicios, EntornoBd.Responsable);

        var error = await Assert.ThrowsAsync<ReglaDeNegocioException>(() => Con(async sp =>
        {
            var prestamo = (await sp.GetRequiredService<IPrestamoRepository>().ObtenerPorIdAsync(solicitud.Id, CancellationToken.None))!;
            var equipoCargado = (await sp.GetRequiredService<IEquipoRepository>().ObtenerPorIdAsync(equipo.Id, CancellationToken.None))!;
            prestamo.Aprobar(responsable.Id, equipoCargado); // el Domain lo permite: el equipo parece Disponible
            await EntornoBd.EjecutarComoAdminAsync($"UPDATE equipos SET estado = '{estado}' WHERE id = '{equipo.Id}'"); // y otra persona lo cambió
            sp.GetRequiredService<TechAssetDbContext>().Entry(equipoCargado).State = EntityState.Detached; // solo viaja el préstamo
            await sp.GetRequiredService<IUnidadDeTrabajo>().GuardarAsync(CancellationToken.None);
            return 0;
        }));

        Assert.Equal(codigo, error.Codigo);
        Assert.Equal("Pendiente", await DatosTst.EstadoDePrestamoAsync(solicitud.Id));
    }

    [FactBd]
    public async Task Los_listados_traen_el_prestamo_con_nombres_vencimiento_y_aprobador()
    {
        var consultas = _servicios.GetRequiredService<IReloj>();
        var devueltos = await Con(sp => sp.GetRequiredService<IConsultaService>().ListarPrestamosAsync(
            new FiltroPrestamos("Devuelto", null, null, null, null, false, 1, 100), new Actor(Guid.NewGuid(), RolUsuario.Administrador), CancellationToken.None));
        var activos = await Con(sp => sp.GetRequiredService<IConsultaService>().ListarPrestamosAsync(
            new FiltroPrestamos(null, null, null, null, null, true, 1, 100), new Actor(Guid.NewGuid(), RolUsuario.ResponsableTecnologia), CancellationToken.None));

        Assert.All(devueltos.Valor!.Elementos, p => Assert.NotNull(p.FechaDevolucionReal));
        Assert.All(activos.Valor!.Elementos, p => Assert.Equal("Activo", p.Estado));
        Assert.Equal(activos.Valor.Elementos.OrderBy(p => p.FechaDevolucion).Select(p => p.Id), activos.Valor.Elementos.Select(p => p.Id));
        var vencidos = activos.Valor.Elementos.Where(p => p.Vencido).ToList();
        Assert.All(vencidos, p => Assert.True(p.FechaDevolucion < consultas.Hoy));
        Assert.All(activos.Valor.Elementos, p => Assert.False(string.IsNullOrEmpty(p.AprobadoPorNombre)));
        Assert.All(activos.Valor.Elementos, p => Assert.False(string.IsNullOrEmpty(p.UsuarioNombre)));
    }
}
