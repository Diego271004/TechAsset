using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Domain.Tests;

public class EquipoTests
{
    private static Equipo Nuevo(EstadoEquipo estado = EstadoEquipo.Disponible)
    {
        var equipo = Equipo.Registrar("inv-0001", "Laptop Latitude", "Laptops", "Dell");
        if (estado is EstadoEquipo.Mantenimiento or EstadoEquipo.Baja)
        {
            equipo.CambiarEstado(estado, false);
        }
        else if (estado == EstadoEquipo.Prestado)
        {
            equipo.MarcarPrestado();
        }
        return equipo;
    }

    private static ReglaDeNegocioException Falla(Action accion) => Assert.Throws<ReglaDeNegocioException>(accion);

    [Fact]
    public void RN07_registrar_normaliza_el_codigo_y_nace_Disponible()
    {
        var equipo = Equipo.Registrar("  inv-0042 ", "Monitor", "Monitores", "HP");

        Assert.Equal("INV-0042", equipo.CodigoPatrimonial);
        Assert.Equal(EstadoEquipo.Disponible, equipo.Estado);
        Assert.NotEqual(Guid.Empty, equipo.Id);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("INV 01")]
    [InlineData("INV#01")]
    public void RN07_un_codigo_vacio_o_con_formato_invalido_se_rechaza(string codigo)
    {
        var error = Falla(() => Equipo.Registrar(codigo, "Monitor", "Monitores", "HP"));

        Assert.Equal(CodigosRegla.Rn07, error.Codigo);
    }

    [Fact]
    public void Una_categoria_fuera_de_las_siete_se_rechaza_con_el_mensaje_unico()
    {
        var error = Falla(() => Equipo.Registrar("INV-1", "Cafetera", "Cafeteras", "Oster"));

        Assert.Equal(MensajesValidacion.CategoriaInvalida, error.Message);
    }

    [Theory]
    [InlineData(EstadoEquipo.Disponible, EstadoEquipo.Mantenimiento)]
    [InlineData(EstadoEquipo.Disponible, EstadoEquipo.Baja)]
    [InlineData(EstadoEquipo.Mantenimiento, EstadoEquipo.Disponible)]
    [InlineData(EstadoEquipo.Mantenimiento, EstadoEquipo.Baja)]
    public void Las_transiciones_manuales_validas_se_aceptan(EstadoEquipo desde, EstadoEquipo hacia)
    {
        var equipo = Nuevo(desde);

        equipo.CambiarEstado(hacia, tienePrestamoActivo: false);

        Assert.Equal(hacia, equipo.Estado);
    }

    [Theory]
    [InlineData(EstadoEquipo.Disponible, EstadoEquipo.Prestado)]
    [InlineData(EstadoEquipo.Mantenimiento, EstadoEquipo.Prestado)]
    public void El_estado_Prestado_no_se_asigna_a_mano(EstadoEquipo desde, EstadoEquipo hacia)
    {
        var equipo = Nuevo(desde);

        var error = Falla(() => equipo.CambiarEstado(hacia, false));

        Assert.Equal(MensajesValidacion.EstadoPrestadoSoloPorPrestamo, error.Message);
    }

    [Theory]
    [InlineData(EstadoEquipo.Disponible)]
    [InlineData(EstadoEquipo.Mantenimiento)]
    [InlineData(EstadoEquipo.Baja)]
    public void Baja_es_terminal(EstadoEquipo hacia)
    {
        var equipo = Nuevo(EstadoEquipo.Baja);

        var error = Falla(() => equipo.CambiarEstado(hacia, false));

        Assert.Equal(MensajesValidacion.EquipoDadoDeBaja, error.Message);
        Assert.Equal(EstadoEquipo.Baja, equipo.Estado);
    }

    [Theory]
    [InlineData(EstadoEquipo.Mantenimiento)]
    [InlineData(EstadoEquipo.Baja)]
    [InlineData(EstadoEquipo.Disponible)]
    public void Un_equipo_Prestado_no_cambia_a_mano_a_ningun_estado(EstadoEquipo hacia)
    {
        var equipo = Nuevo(EstadoEquipo.Prestado);

        var error = Falla(() => equipo.CambiarEstado(hacia, tienePrestamoActivo: true));

        Assert.Equal(CodigosRegla.EquipoConPrestamoActivo, error.Codigo);
        Assert.Equal(EstadoEquipo.Prestado, equipo.Estado);
    }

    [Theory]
    [InlineData(EstadoEquipo.Mantenimiento)]
    [InlineData(EstadoEquipo.Baja)]
    public void No_pasa_a_Mantenimiento_ni_a_Baja_si_la_base_dice_que_tiene_un_prestamo_activo(EstadoEquipo hacia)
    {
        var equipo = Nuevo();

        var error = Falla(() => equipo.CambiarEstado(hacia, tienePrestamoActivo: true));

        Assert.Equal(MensajesValidacion.EquipoConPrestamoActivo, error.Message);
        Assert.Equal(EstadoEquipo.Disponible, equipo.Estado);
    }

    [Fact]
    public void Cambiar_al_mismo_estado_no_hace_nada()
    {
        var equipo = Nuevo(EstadoEquipo.Mantenimiento);

        equipo.CambiarEstado(EstadoEquipo.Mantenimiento, false);

        Assert.Equal(EstadoEquipo.Mantenimiento, equipo.Estado);
    }

    [Fact]
    public void RN01_a_RN03_MarcarPrestado_solo_funciona_con_un_equipo_Disponible()
    {
        var disponible = Nuevo();
        disponible.MarcarPrestado();
        Assert.Equal(EstadoEquipo.Prestado, disponible.Estado);

        Assert.Equal(CodigosRegla.Rn01, Falla(() => disponible.MarcarPrestado()).Codigo);
        Assert.Equal(CodigosRegla.Rn02, Falla(() => Nuevo(EstadoEquipo.Mantenimiento).MarcarPrestado()).Codigo);
        Assert.Equal(CodigosRegla.Rn03, Falla(() => Nuevo(EstadoEquipo.Baja).MarcarPrestado()).Codigo);
    }

    [Fact]
    public void Liberar_devuelve_un_equipo_Prestado_a_Disponible_y_falla_en_otro_estado()
    {
        var equipo = Nuevo(EstadoEquipo.Prestado);
        equipo.Liberar();
        Assert.Equal(EstadoEquipo.Disponible, equipo.Estado);

        Falla(() => equipo.Liberar());
    }

    [Fact]
    public void Actualizar_datos_no_cambia_el_codigo_ni_el_estado()
    {
        var equipo = Nuevo(EstadoEquipo.Mantenimiento);

        equipo.ActualizarDatos(" Monitor 27 ", "Monitores", " LG ");

        Assert.Equal(("INV-0001", "Monitor 27", "Monitores", "LG", EstadoEquipo.Mantenimiento),
            (equipo.CodigoPatrimonial, equipo.Nombre, equipo.Categoria, equipo.Marca, equipo.Estado));
    }
}
