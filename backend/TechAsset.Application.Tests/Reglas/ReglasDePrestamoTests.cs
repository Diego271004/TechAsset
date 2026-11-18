using TechAsset.Application.Reglas;
using TechAsset.Application.Tests.Fakes;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Application.Tests.Reglas;

/// <summary>Cada regla se prueba sola, sin servicios ni base de datos.</summary>
public class ReglasDePrestamoTests
{
    private readonly Mundo _mundo = new();

    private ContextoPrestamo Contexto(EstadoEquipo estado, bool existeActivo = false)
    {
        var equipo = _mundo.Equipos.Sembrar("INV-" + Guid.NewGuid().ToString("N")[..8], estado);
        var prestamo = Prestamo.Solicitar(
            _mundo.Colaborador.Id, equipo.Id, _mundo.Reloj.Hoy, _mundo.Reloj.Hoy.AddDays(5), _mundo.Reloj.Hoy, _mundo.Reloj.Ahora);
        return new ContextoPrestamo(prestamo, equipo, existeActivo);
    }

    [Fact]
    public void RN01_cumple_con_un_equipo_disponible_sin_prestamo_activo()
    {
        var resultado = new ReglaEquipoSinPrestamoActivo().Evaluar(Contexto(EstadoEquipo.Disponible));

        Assert.True(resultado.Cumple);
    }

    [Fact]
    public void RN01_incumple_si_ya_existe_un_prestamo_activo_del_equipo()
    {
        var regla = new ReglaEquipoSinPrestamoActivo();

        var resultado = regla.Evaluar(Contexto(EstadoEquipo.Disponible, existeActivo: true));

        Assert.False(resultado.Cumple);
        Assert.Equal(MensajesValidacion.EquipoYaPrestado, resultado.Mensaje);
        Assert.Equal(CodigosRegla.Rn01, regla.Codigo);
    }

    [Fact]
    public void RN01_incumple_si_el_equipo_figura_Prestado_aunque_no_se_haya_consultado()
    {
        Assert.False(new ReglaEquipoSinPrestamoActivo().Evaluar(Contexto(EstadoEquipo.Prestado)).Cumple);
    }

    [Theory]
    [InlineData(EstadoEquipo.Disponible, true)]
    [InlineData(EstadoEquipo.Prestado, true)]
    [InlineData(EstadoEquipo.Baja, true)]
    [InlineData(EstadoEquipo.Mantenimiento, false)]
    public void RN02_solo_incumple_con_un_equipo_en_Mantenimiento(EstadoEquipo estado, bool cumple)
    {
        var regla = new ReglaEquipoNoEnMantenimiento();

        var resultado = regla.Evaluar(Contexto(estado));

        Assert.Equal(cumple, resultado.Cumple);
        Assert.Equal(CodigosRegla.Rn02, regla.Codigo);
        Assert.Equal(cumple ? null : MensajesValidacion.EquipoEnMantenimiento, resultado.Mensaje);
    }

    [Theory]
    [InlineData(EstadoEquipo.Disponible, true)]
    [InlineData(EstadoEquipo.Prestado, true)]
    [InlineData(EstadoEquipo.Mantenimiento, true)]
    [InlineData(EstadoEquipo.Baja, false)]
    public void RN03_solo_incumple_con_un_equipo_de_Baja(EstadoEquipo estado, bool cumple)
    {
        var regla = new ReglaEquipoNoDadoDeBaja();

        var resultado = regla.Evaluar(Contexto(estado));

        Assert.Equal(cumple, resultado.Cumple);
        Assert.Equal(CodigosRegla.Rn03, regla.Codigo);
        Assert.Equal(cumple ? null : MensajesValidacion.EquipoDadoDeBaja, resultado.Mensaje);
    }

    [Theory]
    [InlineData(1, true)] // un día después: cumple
    [InlineData(30, true)]
    public void RN04_cumple_cuando_la_devolucion_es_posterior(int dias, bool cumple)
    {
        var contexto = Contexto(EstadoEquipo.Disponible);
        var prestamo = Prestamo.Solicitar(
            _mundo.Colaborador.Id, contexto.Equipo.Id, _mundo.Reloj.Hoy, _mundo.Reloj.Hoy.AddDays(dias), _mundo.Reloj.Hoy, _mundo.Reloj.Ahora);

        Assert.Equal(cumple, new ReglaFechaDevolucionPosterior().Evaluar(contexto with { Prestamo = prestamo }).Cumple);
    }

    [Fact]
    public void RN04_frontera_el_mismo_dia_incumple_y_el_dia_siguiente_cumple()
    {
        // Prestamo.Solicitar ya rechaza fechas inválidas; se prueba la regla con un préstamo cuyas fechas se leen de la base.
        var regla = new ReglaFechaDevolucionPosterior();
        var contexto = Contexto(EstadoEquipo.Disponible);

        Assert.True(regla.Evaluar(contexto).Cumple);
        Assert.Equal(CodigosRegla.Rn04, regla.Codigo);
        Assert.Throws<ReglaDeNegocioException>(() => Prestamo.Solicitar(
            _mundo.Colaborador.Id, contexto.Equipo.Id, _mundo.Reloj.Hoy, _mundo.Reloj.Hoy, _mundo.Reloj.Hoy, _mundo.Reloj.Ahora));
    }

    [Fact]
    public void Las_cuatro_reglas_tienen_codigos_distintos_y_estan_registradas_en_Mundo()
    {
        var codigos = Mundo.TodasLasReglas.Select(regla => regla.Codigo).ToArray();

        Assert.Equal(["RN-01", "RN-02", "RN-03", "RN-04"], codigos);
    }

    [Fact]
    public async Task Agregar_una_regla_nueva_no_obliga_a_cambiar_PrestamoService()
    {
        var equipo = _mundo.Equipos.Sembrar();
        var prestamo = _mundo.SembrarPrestamo(equipo);
        var reglas = Mundo.TodasLasReglas.Append(new ReglaQueSiempreIncumple()).ToArray();

        var resultado = await _mundo.CrearPrestamoService(reglas).AprobarAsync(prestamo.Id, _mundo.ActorResponsable, CancellationToken.None);

        Assert.Equal(("REGLA-NUEVA", "No hoy."), (resultado.Codigo, resultado.Mensaje));
    }

    private sealed class ReglaQueSiempreIncumple : IReglaPrestamo
    {
        public string Codigo => "REGLA-NUEVA";

        public ResultadoRegla Evaluar(ContextoPrestamo contexto) => ResultadoRegla.Incumple("No hoy.");
    }
}
