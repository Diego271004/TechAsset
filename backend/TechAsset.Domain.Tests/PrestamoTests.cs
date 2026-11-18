using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Domain.Tests;

public class PrestamoTests
{
    private static readonly DateOnly Hoy = new(2026, 11, 17);
    private static readonly DateTimeOffset Ahora = new(2026, 11, 17, 10, 0, 0, TimeSpan.Zero);
    private static readonly Guid Colaborador = Guid.NewGuid();
    private static readonly Guid Responsable = Guid.NewGuid();

    private static Equipo EquipoDisponible() => Equipo.Registrar("INV-0001", "Laptop", "Laptops", "Dell");

    private static Prestamo Pendiente(Equipo equipo, int dias = 7) =>
        Prestamo.Solicitar(Colaborador, equipo.Id, Hoy, Hoy.AddDays(dias), Hoy, Ahora);

    private static Prestamo Activo(Equipo equipo)
    {
        var prestamo = Pendiente(equipo);
        prestamo.Aprobar(Responsable, equipo);
        return prestamo;
    }

    private static ReglaDeNegocioException Falla(Action accion) => Assert.Throws<ReglaDeNegocioException>(accion);

    [Fact]
    public void Solicitar_crea_un_prestamo_Pendiente_sin_aprobador()
    {
        var equipo = EquipoDisponible();

        var prestamo = Pendiente(equipo);

        Assert.Equal((EstadoPrestamo.Pendiente, Colaborador, equipo.Id), (prestamo.Estado, prestamo.UsuarioId, prestamo.EquipoId));
        Assert.Null(prestamo.AprobadoPorId);
        Assert.Null(prestamo.FechaDevolucionReal);
        Assert.Equal(Hoy.AddDays(7), prestamo.FechaDevolucion);
    }

    [Fact]
    public void RN05_sin_persona_que_reciba_el_equipo_no_hay_prestamo()
    {
        var error = Falla(() => Prestamo.Solicitar(Guid.Empty, Guid.NewGuid(), Hoy, Hoy.AddDays(1), Hoy, Ahora));

        Assert.Equal(CodigosRegla.Rn05, error.Codigo);
    }

    [Theory]
    [InlineData(0)] // mismo día
    [InlineData(-1)] // antes
    [InlineData(-30)]
    public void RN04_la_devolucion_prevista_debe_ser_estrictamente_posterior_al_prestamo(int dias)
    {
        var error = Falla(() => Prestamo.Solicitar(Colaborador, Guid.NewGuid(), Hoy, Hoy.AddDays(dias), Hoy, Ahora));

        Assert.Equal((CodigosRegla.Rn04, MensajesValidacion.FechaDevolucionNoPosterior), (error.Codigo, error.Message));
    }

    [Fact]
    public void RN04_un_dia_despues_es_valido()
    {
        Assert.Equal(Hoy.AddDays(1), Pendiente(EquipoDisponible(), 1).FechaDevolucion);
    }

    [Fact]
    public void La_fecha_de_prestamo_no_puede_ser_anterior_a_hoy()
    {
        var error = Falla(() => Prestamo.Solicitar(Colaborador, Guid.NewGuid(), Hoy.AddDays(-1), Hoy.AddDays(3), Hoy, Ahora));

        Assert.Equal(MensajesValidacion.FechaPrestamoPasada, error.Message);
    }

    [Fact]
    public void Aprobar_deja_Activo_al_prestamo_Prestado_al_equipo_y_guarda_quien_aprobo()
    {
        var equipo = EquipoDisponible();
        var prestamo = Pendiente(equipo);

        prestamo.Aprobar(Responsable, equipo);

        Assert.Equal((EstadoPrestamo.Activo, Responsable, EstadoEquipo.Prestado), (prestamo.Estado, prestamo.AprobadoPorId, equipo.Estado));
        Assert.Equal(Colaborador, prestamo.UsuarioId); // el responsable de RN-05 sigue siendo quien recibe el equipo
    }

    [Theory]
    [InlineData(EstadoEquipo.Prestado, CodigosRegla.Rn01)]
    [InlineData(EstadoEquipo.Mantenimiento, CodigosRegla.Rn02)]
    [InlineData(EstadoEquipo.Baja, CodigosRegla.Rn03)]
    public void Aprobar_sobre_un_equipo_no_disponible_lo_rechaza_el_Domain_y_no_cambia_nada(EstadoEquipo estado, string codigo)
    {
        var equipo = EquipoDisponible();
        var prestamo = Pendiente(equipo);
        if (estado == EstadoEquipo.Prestado)
        {
            equipo.MarcarPrestado();
        }
        else
        {
            equipo.CambiarEstado(estado, false);
        }

        var error = Falla(() => prestamo.Aprobar(Responsable, equipo));

        Assert.Equal(codigo, error.Codigo);
        Assert.Equal(EstadoPrestamo.Pendiente, prestamo.Estado);
        Assert.Null(prestamo.AprobadoPorId);
    }

    [Fact]
    public void Aprobar_con_el_equipo_de_otro_prestamo_se_rechaza()
    {
        var prestamo = Pendiente(EquipoDisponible());
        var otro = Equipo.Registrar("INV-0002", "Otro", "Laptops", "HP");

        var error = Falla(() => prestamo.Aprobar(Responsable, otro));

        Assert.Equal(MensajesValidacion.PrestamoDeOtroEquipo, error.Message);
    }

    [Fact]
    public void Solo_un_prestamo_Pendiente_se_aprueba_o_se_rechaza()
    {
        var equipo = EquipoDisponible();
        var activo = Activo(equipo);

        Assert.Equal(CodigosRegla.EstadoDePrestamo, Falla(() => activo.Aprobar(Responsable, equipo)).Codigo);
        Assert.Equal(CodigosRegla.EstadoDePrestamo, Falla(() => activo.Rechazar(Responsable, "tarde")).Codigo);
    }

    [Fact]
    public void Rechazar_guarda_el_motivo_opcional_y_no_toca_el_equipo()
    {
        var equipo = EquipoDisponible();
        var prestamo = Pendiente(equipo);

        prestamo.Rechazar(Responsable, "  Sin sustento. ");

        Assert.Equal((EstadoPrestamo.Rechazado, "Sin sustento.", Responsable, EstadoEquipo.Disponible),
            (prestamo.Estado, prestamo.Observacion, prestamo.AprobadoPorId, equipo.Estado));
    }

    [Fact]
    public void Rechazar_sin_motivo_deja_la_observacion_vacia()
    {
        var prestamo = Pendiente(EquipoDisponible());

        prestamo.Rechazar(Responsable, "   ");

        Assert.Null(prestamo.Observacion);
    }

    [Fact]
    public void Devolver_deja_Devuelto_libera_el_equipo_y_guarda_fecha_real_y_observaciones()
    {
        var equipo = EquipoDisponible();
        var prestamo = Activo(equipo);

        prestamo.Devolver(Hoy.AddDays(3), " Con cargador. ", equipo);

        Assert.Equal((EstadoPrestamo.Devuelto, Hoy.AddDays(3), "Con cargador.", EstadoEquipo.Disponible),
            (prestamo.Estado, prestamo.FechaDevolucionReal, prestamo.Observacion, equipo.Estado));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void RN10_sin_observaciones_no_se_puede_devolver(string? observaciones)
    {
        var equipo = EquipoDisponible();
        var prestamo = Activo(equipo);

        var error = Falla(() => prestamo.Devolver(Hoy, observaciones, equipo));

        Assert.Equal((CodigosRegla.Rn10, MensajesValidacion.ObservacionesVacias), (error.Codigo, error.Message));
        Assert.Equal((EstadoPrestamo.Activo, EstadoEquipo.Prestado), (prestamo.Estado, equipo.Estado));
    }

    [Fact]
    public void La_devolucion_real_puede_ser_el_mismo_dia_del_prestamo_o_antes_de_la_prevista()
    {
        var equipo = EquipoDisponible();
        var prestamo = Activo(equipo);

        prestamo.Devolver(prestamo.FechaPrestamo, "Mismo día.", equipo);

        Assert.Equal(prestamo.FechaPrestamo, prestamo.FechaDevolucionReal);
        Assert.True(prestamo.FechaDevolucionReal < prestamo.FechaDevolucion);
    }

    [Fact]
    public void RN04_la_devolucion_real_no_puede_ser_anterior_al_prestamo()
    {
        var equipo = EquipoDisponible();
        var prestamo = Activo(equipo);

        var error = Falla(() => prestamo.Devolver(prestamo.FechaPrestamo.AddDays(-1), "Antes.", equipo));

        Assert.Equal((CodigosRegla.Rn04, MensajesValidacion.FechaDevolucionRealAnterior), (error.Codigo, error.Message));
    }

    [Fact]
    public void Solo_un_prestamo_Activo_se_devuelve()
    {
        var equipo = EquipoDisponible();

        Assert.Equal(CodigosRegla.EstadoDePrestamo, Falla(() => Pendiente(equipo).Devolver(Hoy, "x", equipo)).Codigo);

        var devuelto = Activo(equipo);
        devuelto.Devolver(Hoy, "ok", equipo);
        Assert.Equal(CodigosRegla.EstadoDePrestamo, Falla(() => devuelto.Devolver(Hoy, "otra vez", equipo)).Codigo);
    }

    [Theory]
    [InlineData(6, true)] // la prevista era hace 6 días
    [InlineData(0, false)] // vence hoy: todavía no está vencido
    [InlineData(-3, false)]
    public void EstaVencido_solo_aplica_a_un_prestamo_Activo_con_la_prevista_ya_pasada(int diasDesdePrevista, bool vencido)
    {
        var equipo = EquipoDisponible();
        var prestamo = Activo(equipo);

        Assert.Equal(vencido, prestamo.EstaVencido(prestamo.FechaDevolucion.AddDays(diasDesdePrevista)));
    }

    [Fact]
    public void Un_prestamo_Pendiente_nunca_esta_vencido()
    {
        Assert.False(Pendiente(EquipoDisponible()).EstaVencido(Hoy.AddDays(100)));
    }


    [Fact]
    public void S31_el_registro_directo_deja_el_prestamo_Activo_con_el_responsable_como_aprobador_y_el_equipo_Prestado()
    {
        var equipo = EquipoDisponible();

        var prestamo = Prestamo.RegistrarDirecto(Colaborador, equipo.Id, Hoy, Hoy.AddDays(4), Responsable, equipo, Hoy, Ahora);

        Assert.Equal((EstadoPrestamo.Activo, Colaborador, Responsable, EstadoEquipo.Prestado),
            (prestamo.Estado, prestamo.UsuarioId, prestamo.AprobadoPorId, equipo.Estado));
    }

    [Theory]
    [InlineData(EstadoEquipo.Prestado, CodigosRegla.Rn01)]
    [InlineData(EstadoEquipo.Mantenimiento, CodigosRegla.Rn02)]
    [InlineData(EstadoEquipo.Baja, CodigosRegla.Rn03)]
    public void S31_RN01_a_RN03_el_registro_directo_sobre_un_equipo_no_disponible_se_rechaza_en_el_Domain(EstadoEquipo estado, string codigo)
    {
        var equipo = EquipoDisponible();
        if (estado == EstadoEquipo.Prestado)
        {
            equipo.MarcarPrestado();
        }
        else
        {
            equipo.CambiarEstado(estado, false);
        }

        var error = Falla(() => Prestamo.RegistrarDirecto(Colaborador, equipo.Id, Hoy, Hoy.AddDays(4), Responsable, equipo, Hoy, Ahora));

        Assert.Equal(codigo, error.Codigo);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-2)]
    public void S31_RN04_el_registro_directo_exige_devolucion_posterior_y_no_toca_el_equipo(int dias)
    {
        var equipo = EquipoDisponible();

        var error = Falla(() => Prestamo.RegistrarDirecto(Colaborador, equipo.Id, Hoy, Hoy.AddDays(dias), Responsable, equipo, Hoy, Ahora));

        Assert.Equal(CodigosRegla.Rn04, error.Codigo);
        Assert.Equal(EstadoEquipo.Disponible, equipo.Estado);
    }
}
