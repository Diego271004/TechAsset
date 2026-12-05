using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Tests.Fakes;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Application.Tests.Services;

public class EquipoServiceTests
{
    private readonly Mundo _mundo = new();

    private static CrearEquipoDto Valido() => new("inv-0042", "Laptop Latitude", "Laptops", "Dell");

    private Task<ResultadoOperacion<EquipoDto>> Registrar(CrearEquipoDto dto, Actor? actor = null) =>
        _mundo.CrearEquipoService().RegistrarAsync(dto, actor ?? _mundo.ActorResponsable, CancellationToken.None);

    private Task<ResultadoOperacion<EquipoDto>> CambiarEstado(Guid id, string? estado, Actor? actor = null) =>
        _mundo.CrearEquipoService().CambiarEstadoAsync(id, new CambiarEstadoEquipoDto(estado), actor ?? _mundo.ActorResponsable, CancellationToken.None);

    [Fact]
    public async Task Registrar_normaliza_el_codigo_deja_el_equipo_Disponible_y_registra_el_movimiento()
    {
        var resultado = await Registrar(Valido() with { CodigoPatrimonial = "  inv-0042 " });

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
        Assert.Equal("INV-0042", resultado.Valor!.CodigoPatrimonial);
        Assert.Equal("Disponible", resultado.Valor.Estado);
        var movimiento = Assert.Single(_mundo.Movimientos.Movimientos);
        Assert.Equal((EntidadMovimiento.Equipo, "Registrar"), (movimiento.Entidad, movimiento.Accion));
    }

    [Theory]
    [InlineData("!!!")]
    [InlineData("---")]
    public async Task Nombre_y_marca_sin_letras_ni_numeros_se_rechazan(string texto)
    {
        var resultado = await Registrar(Valido() with { Nombre = texto, Marca = texto });

        Assert.Equal(MensajesValidacion.EquipoNombreFormatoInvalido, resultado.Errores[CamposFormulario.Nombre][0]);
        Assert.Equal(MensajesValidacion.MarcaFormatoInvalido, resultado.Errores[CamposFormulario.Marca][0]);
    }

    [Fact]
    public async Task Nombre_con_numeros_y_marca_con_simbolos_habituales_se_aceptan()
    {
        var resultado = await Registrar(Valido() with { Nombre = "Monitor 24\" FHD", Marca = "HP" });

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
    }

    [Fact]
    public async Task Todos_los_campos_vacios_devuelven_un_error_por_campo()
    {
        var resultado = await Registrar(new CrearEquipoDto("", "", "", ""));

        Assert.Equal(MensajesValidacion.CodigoPatrimonialVacio, resultado.Errores[CamposFormulario.CodigoPatrimonial][0]);
        Assert.Equal(MensajesValidacion.EquipoNombreVacio, resultado.Errores[CamposFormulario.Nombre][0]);
        Assert.Equal(MensajesValidacion.CategoriaVacia, resultado.Errores[CamposFormulario.Categoria][0]);
        Assert.Equal(MensajesValidacion.MarcaVacia, resultado.Errores[CamposFormulario.Marca][0]);
    }

    [Theory]
    [InlineData("INV 0042")] // espacios dentro
    [InlineData("INV#0042")] // símbolo no permitido
    [InlineData("-INV0042")] // no empieza con letra o número
    public async Task Un_codigo_con_formato_invalido_se_rechaza(string codigo)
    {
        var resultado = await Registrar(Valido() with { CodigoPatrimonial = codigo });

        Assert.Equal(MensajesValidacion.CodigoPatrimonialInvalido, resultado.Errores[CamposFormulario.CodigoPatrimonial][0]);
    }

    [Fact]
    public async Task Un_codigo_de_mas_de_50_caracteres_se_rechaza()
    {
        var resultado = await Registrar(Valido() with { CodigoPatrimonial = new string('A', 51) });

        Assert.Equal(MensajesValidacion.CodigoPatrimonialInvalido, resultado.Errores[CamposFormulario.CodigoPatrimonial][0]);
    }

    [Fact]
    public async Task Una_categoria_fuera_de_las_siete_se_rechaza()
    {
        var resultado = await Registrar(Valido() with { Categoria = "Cafeteras" });

        Assert.Equal(MensajesValidacion.CategoriaInvalida, resultado.Errores[CamposFormulario.Categoria][0]);
    }

    [Fact]
    public async Task RN07_un_codigo_repetido_devuelve_409_con_el_campo_aunque_cambie_el_formato()
    {
        _mundo.Equipos.Sembrar("INV-0042");

        var resultado = await Registrar(Valido() with { CodigoPatrimonial = " inv-0042" });

        Assert.Equal(EstadoOperacion.Conflicto, resultado.Estado);
        Assert.Equal((MensajesValidacion.CodigoPatrimonialYaRegistrado, CodigosRegla.Rn07, CamposFormulario.CodigoPatrimonial),
            (resultado.Mensaje, resultado.Codigo, resultado.Campo));
        Assert.Single(_mundo.Equipos.Equipos);
    }

    [Fact]
    public async Task Un_Colaborador_no_registra_equipos()
    {
        var resultado = await Registrar(Valido(), _mundo.ActorColaborador);

        Assert.Equal(EstadoOperacion.SinPermiso, resultado.Estado);
    }

    [Theory]
    [InlineData(RolUsuario.Administrador)]
    [InlineData(RolUsuario.ResponsableTecnologia)]
    public async Task El_Administrador_y_el_Responsable_registran_equipos(RolUsuario rol)
    {
        var resultado = await Registrar(Valido(), new Actor(Guid.NewGuid(), rol));

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
    }

    [Fact]
    public async Task Actualizar_cambia_nombre_categoria_y_marca_pero_no_el_codigo()
    {
        var equipo = _mundo.Equipos.Sembrar("INV-0001");

        var resultado = await _mundo.CrearEquipoService().ActualizarAsync(
            equipo.Id, new ActualizarEquipoDto("Monitor 24", "Monitores", "HP"), _mundo.ActorResponsable, CancellationToken.None);

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
        Assert.Equal(("INV-0001", "Monitor 24", "Monitores", "HP"), (equipo.CodigoPatrimonial, equipo.Nombre, equipo.Categoria, equipo.Marca));
    }

    [Fact]
    public async Task Actualizar_un_equipo_inexistente_es_404()
    {
        var resultado = await _mundo.CrearEquipoService().ActualizarAsync(
            Guid.NewGuid(), new ActualizarEquipoDto("Monitor", "Monitores", "HP"), _mundo.ActorResponsable, CancellationToken.None);

        Assert.Equal(EstadoOperacion.NoEncontrado, resultado.Estado);
    }

    [Fact]
    public async Task RF08_cambiar_a_Mantenimiento_registra_el_movimiento_con_estado_anterior_y_nuevo()
    {
        var equipo = _mundo.Equipos.Sembrar();

        var resultado = await CambiarEstado(equipo.Id, "Mantenimiento");

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
        Assert.Equal(EstadoEquipo.Mantenimiento, equipo.Estado);
        var movimiento = Assert.Single(_mundo.Movimientos.Movimientos);
        Assert.Equal(("CambiarEstado", "Disponible", "Mantenimiento"), (movimiento.Accion, movimiento.EstadoAnterior, movimiento.EstadoNuevo));
    }

    [Fact]
    public async Task Cambiar_al_mismo_estado_no_guarda_ni_registra_nada()
    {
        var equipo = _mundo.Equipos.Sembrar();

        await CambiarEstado(equipo.Id, "Disponible");

        Assert.Empty(_mundo.Movimientos.Movimientos);
        Assert.Equal(0, _mundo.Unidad.Guardados);
    }

    [Theory]
    [InlineData("Prestado")]
    [InlineData("Perdido")]
    public async Task Un_estado_a_mano_invalido_o_Prestado_se_rechaza(string estado)
    {
        var equipo = _mundo.Equipos.Sembrar();

        var resultado = await CambiarEstado(equipo.Id, estado);

        Assert.NotEqual(EstadoOperacion.Exitoso, resultado.Estado);
        Assert.Equal(EstadoEquipo.Disponible, equipo.Estado);
    }

    [Fact]
    public async Task Un_equipo_con_prestamo_activo_no_pasa_a_Mantenimiento_ni_a_Baja()
    {
        var equipo = _mundo.Equipos.Sembrar();
        _mundo.SembrarPrestamo(equipo, EstadoPrestamo.Activo);

        var aMantenimiento = await CambiarEstado(equipo.Id, "Mantenimiento");
        var aBaja = await CambiarEstado(equipo.Id, "Baja");

        Assert.Equal(EstadoOperacion.Conflicto, aMantenimiento.Estado);
        Assert.Equal(EstadoOperacion.Conflicto, aBaja.Estado);
        Assert.Equal(MensajesValidacion.EquipoConPrestamoActivo, aBaja.Mensaje);
        Assert.Equal(EstadoEquipo.Prestado, equipo.Estado);
    }

    [Fact]
    public async Task Un_equipo_dado_de_baja_ya_no_cambia_de_estado()
    {
        var equipo = _mundo.Equipos.Sembrar(estado: EstadoEquipo.Baja);

        var resultado = await CambiarEstado(equipo.Id, "Disponible");

        Assert.Equal(EstadoOperacion.Conflicto, resultado.Estado);
        Assert.Equal(MensajesValidacion.EquipoDadoDeBaja, resultado.Mensaje);
    }

    [Fact]
    public async Task Si_la_base_rechaza_el_cambio_la_respuesta_es_409_con_el_codigo_de_la_regla()
    {
        var equipo = _mundo.Equipos.Sembrar();
        _mundo.Unidad.FalloAlGuardar = new ReglaDeNegocioException(CodigosRegla.EquipoConPrestamoActivo, MensajesValidacion.EquipoConPrestamoActivo);

        var resultado = await CambiarEstado(equipo.Id, "Baja");

        Assert.Equal((EstadoOperacion.Conflicto, CodigosRegla.EquipoConPrestamoActivo), (resultado.Estado, resultado.Codigo));
    }
}
