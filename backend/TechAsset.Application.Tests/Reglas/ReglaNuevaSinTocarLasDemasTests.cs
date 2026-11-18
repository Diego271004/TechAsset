using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Reglas;
using TechAsset.Application.Tests.Fakes;
using TechAsset.Domain.Exceptions;
using TechAsset.Domain.Enums;

namespace TechAsset.Application.Tests.Reglas;

/// <summary>
/// Demostración del principio abierto/cerrado (OCP): una regla nueva se agrega con UNA clase que implementa
/// <see cref="IReglaPrestamo"/> y se suma a la lista de estrategias. Ni <c>PrestamoService</c> ni las cuatro reglas
/// RN-01 a RN-04 cambian: este archivo es lo único que existe de más. La regla es de ejemplo (no es del caso).
/// </summary>
public class ReglaNuevaSinTocarLasDemasTests
{
    private const int DiasMaximos = 30;
    private const string CodigoDeEjemplo = "EJEMPLO-DURACION";
    private const string MensajeDeEjemplo = "El préstamo no puede durar más de 30 días.";

    /// <summary>La regla nueva: la única pieza de código que se escribió para esta demostración.</summary>
    private sealed class ReglaDuracionMaximaDeEjemplo : IReglaPrestamo
    {
        public string Codigo => CodigoDeEjemplo;

        public ResultadoRegla Evaluar(ContextoPrestamo contexto) =>
            contexto.Prestamo.FechaDevolucion.DayNumber - contexto.Prestamo.FechaPrestamo.DayNumber > DiasMaximos
                ? ResultadoRegla.Incumple(MensajeDeEjemplo)
                : ResultadoRegla.Cumplida;
    }

    private readonly Mundo _mundo = new();

    private static IReadOnlyList<IReglaPrestamo> ReglasConLaNueva { get; } = [.. Mundo.TodasLasReglas, new ReglaDuracionMaximaDeEjemplo()];

    private Task<ResultadoOperacion<PrestamoDto>> Solicitar(int dias, EstadoEquipo estadoDelEquipo = EstadoEquipo.Disponible)
    {
        var equipo = _mundo.Equipos.Sembrar(estado: estadoDelEquipo);
        var hoy = _mundo.Reloj.Hoy;
        return _mundo.CrearPrestamoService(ReglasConLaNueva).SolicitarAsync(
            new SolicitarPrestamoDto(equipo.Id, hoy, hoy.AddDays(dias)), _mundo.ActorColaborador, CancellationToken.None);
    }

    [Fact]
    public async Task La_regla_nueva_se_aplica_sin_modificar_el_servicio()
    {
        var resultado = await Solicitar(DiasMaximos + 1);

        Assert.Equal((EstadoOperacion.Conflicto, CodigoDeEjemplo, MensajeDeEjemplo), (resultado.Estado, resultado.Codigo, resultado.Mensaje));
        Assert.Empty(_mundo.Prestamos.Prestamos);
    }

    [Fact]
    public async Task Dentro_del_limite_el_prestamo_sigue_aprobandose_como_antes()
    {
        var resultado = await Solicitar(DiasMaximos);

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
    }

    [Fact]
    public async Task Las_reglas_existentes_siguen_actuando_con_la_nueva_presente()
    {
        var resultado = await Solicitar(7, EstadoEquipo.Mantenimiento);

        Assert.Equal((EstadoOperacion.Conflicto, CodigosRegla.Rn02), (resultado.Estado, resultado.Codigo));
    }
}
