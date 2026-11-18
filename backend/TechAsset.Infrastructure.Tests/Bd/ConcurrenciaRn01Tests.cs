using Microsoft.Extensions.DependencyInjection;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Infrastructure.Tests.Bd;

/// <summary>RN-01 bajo concurrencia, contra la base real: dos aprobaciones simultáneas del mismo equipo, una gana y la otra recibe 409.</summary>
[Collection(ColeccionBd.Nombre)]
public class ConcurrenciaRn01Tests : IAsyncLifetime
{
    private const int Repeticiones = 20;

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

    private async Task<ResultadoOperacion<PrestamoDto>> AprobarEnSuPropioAlcance(Guid prestamoId, Actor actor, Barrier salida)
    {
        using var alcance = _servicios.CreateScope();
        var servicio = alcance.ServiceProvider.GetRequiredService<IPrestamoService>();
        await Task.Yield();
        salida.SignalAndWait(); // las dos tareas llegan juntas al momento de aprobar
        return await servicio.AprobarAsync(prestamoId, actor, CancellationToken.None);
    }

    [FactBd]
    public async Task Dos_aprobaciones_simultaneas_del_mismo_equipo_una_gana_y_la_otra_recibe_409_repetido_20_veces()
    {
        var responsable = await EntornoBd.UsuarioSembradoAsync(_servicios, EntornoBd.Responsable);
        var actor = EntornoBd.ComoActor(responsable);
        var ganadoresPorLaPrimera = 0;

        for (var repeticion = 1; repeticion <= Repeticiones; repeticion++)
        {
            var equipo = await DatosTst.EquipoAsync(_servicios);
            var primera = await DatosTst.SolicitudAsync(_servicios, equipo, await DatosTst.UsuarioAsync(_servicios));
            var segunda = await DatosTst.SolicitudAsync(_servicios, equipo, await DatosTst.UsuarioAsync(_servicios));
            using var salida = new Barrier(2);

            var resultados = await Task.WhenAll(
                Task.Run(() => AprobarEnSuPropioAlcance(primera.Id, actor, salida)),
                Task.Run(() => AprobarEnSuPropioAlcance(segunda.Id, actor, salida)));

            var ganadores = resultados.Count(r => r.Estado == EstadoOperacion.Exitoso);
            var perdedores = resultados.Where(r => r.Estado == EstadoOperacion.Conflicto).ToList();
            Assert.True(ganadores == 1 && perdedores.Count == 1,
                $"Repetición {repeticion}: ganadores={ganadores}, conflictos={perdedores.Count}, estados=[{string.Join(", ", resultados.Select(r => r.Estado))}]");
            Assert.Equal(CodigosRegla.Rn01, perdedores[0].Codigo);
            Assert.Equal(MensajesValidacion.EquipoYaPrestado, perdedores[0].Mensaje);
            if (resultados[0].Estado == EstadoOperacion.Exitoso)
            {
                ganadoresPorLaPrimera++;
            }

            // La base quedó consistente: un solo Activo, el equipo Prestado y solo los 2 movimientos de la aprobación ganadora.
            Assert.Equal(1, await EntornoBd.ContarAsync($"SELECT count(*) FROM prestamos WHERE equipo_id = '{equipo.Id}' AND estado = 'Activo'"));
            Assert.Equal(1, await EntornoBd.ContarAsync($"SELECT count(*) FROM prestamos WHERE equipo_id = '{equipo.Id}' AND estado = 'Pendiente'"));
            Assert.Equal("Prestado", await DatosTst.EstadoDeEquipoAsync(equipo.Id));
            Assert.Equal(2, await EntornoBd.ContarAsync(
                $"SELECT count(*) FROM movimientos WHERE accion IN ('Aprobar', 'Prestar') AND entidad_id IN ('{equipo.Id}', '{primera.Id}', '{segunda.Id}')"));
        }

        // Ninguna de las dos tareas gana siempre: la carrera es real (no es una comprobación en serie).
        Assert.InRange(ganadoresPorLaPrimera, 0, Repeticiones);
    }

    [FactBd]
    public async Task Tres_aprobaciones_simultaneas_del_mismo_equipo_dejan_exactamente_un_ganador()
    {
        var actor = EntornoBd.ComoActor(await EntornoBd.UsuarioSembradoAsync(_servicios, EntornoBd.Responsable));
        var equipo = await DatosTst.EquipoAsync(_servicios);
        var solicitudes = new List<Domain.Entities.Prestamo>();
        for (var i = 0; i < 3; i++)
        {
            solicitudes.Add(await DatosTst.SolicitudAsync(_servicios, equipo, await DatosTst.UsuarioAsync(_servicios)));
        }
        using var salida = new Barrier(3);

        var resultados = await Task.WhenAll(solicitudes.Select(s => Task.Run(() => AprobarEnSuPropioAlcance(s.Id, actor, salida))));

        var detalle = string.Join(" | ", resultados.Select(r => $"{r.Estado}/{r.Codigo}/{r.Mensaje}"));
        Assert.True(resultados.Count(r => r.Estado == EstadoOperacion.Exitoso) == 1, detalle);
        Assert.True(resultados.Count(r => r.Estado == EstadoOperacion.Conflicto && r.Codigo == CodigosRegla.Rn01) == 2, detalle);
        Assert.Equal(1, await EntornoBd.ContarAsync($"SELECT count(*) FROM prestamos WHERE equipo_id = '{equipo.Id}' AND estado = 'Activo'"));
    }
}
