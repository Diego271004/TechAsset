using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Tests.Fakes;
using TechAsset.Domain.Common;
using TechAsset.Domain.Enums;

namespace TechAsset.Application.Tests.Services;

public class ConsultaServiceTests
{
    private readonly Mundo _mundo = new();

    [Theory]
    [InlineData(0, 10, 1, 10)]
    [InlineData(-5, 0, 1, 1)]
    [InlineData(3, 500, 3, 100)]
    public async Task La_paginacion_se_corrige_antes_de_consultar(int pagina, int tamano, int paginaEsperada, int tamanoEsperado)
    {
        await _mundo.CrearConsultaService().ListarEquiposAsync(new FiltroEquipos(null, null, null, pagina, tamano), CancellationToken.None);

        Assert.Equal((paginaEsperada, tamanoEsperado), (_mundo.Consultas.UltimoFiltroEquipos!.Pagina, _mundo.Consultas.UltimoFiltroEquipos.TamanoPagina));
    }

    [Fact]
    public async Task El_texto_de_busqueda_se_recorta_y_el_vacio_queda_sin_filtro()
    {
        await _mundo.CrearConsultaService().ListarEquiposAsync(new FiltroEquipos("  dell ", null, null, 1, 10), CancellationToken.None);
        Assert.Equal("dell", _mundo.Consultas.UltimoFiltroEquipos!.Texto);

        await _mundo.CrearConsultaService().ListarEquiposAsync(new FiltroEquipos("   ", null, null, 1, 10), CancellationToken.None);
        Assert.Null(_mundo.Consultas.UltimoFiltroEquipos!.Texto);
    }

    [Theory]
    [InlineData("Perdido", null)]
    [InlineData(null, "Cafeteras")]
    public async Task Un_filtro_invalido_devuelve_400_con_el_campo(string? estado, string? categoria)
    {
        var resultado = await _mundo.CrearConsultaService().ListarEquiposAsync(new FiltroEquipos(null, estado, categoria, 1, 10), CancellationToken.None);

        Assert.Equal(EstadoOperacion.DatosInvalidos, resultado.Estado);
        Assert.Contains(estado is null ? CamposFormulario.Categoria : CamposFormulario.Estado, resultado.Errores.Keys);
    }

    // ---- orden y rango (Fase 6): solo columnas de la lista, nunca un nombre escrito por quien llama

    [Theory]
    [InlineData("codigo; DROP TABLE equipos", null, CamposFormulario.Orden, MensajesValidacion.OrdenInvalido)]
    [InlineData("precio", null, CamposFormulario.Orden, MensajesValidacion.OrdenInvalido)]
    [InlineData("nombre", "arriba", CamposFormulario.Direccion, MensajesValidacion.DireccionInvalida)]
    public async Task Un_orden_o_una_direccion_invalidos_devuelven_400_sin_consultar(string orden, string? direccion, string campo, string mensaje)
    {
        var resultado = await _mundo.CrearConsultaService().ListarEquiposAsync(
            new FiltroEquipos(null, null, null, 1, 10, Orden: orden, Direccion: direccion), CancellationToken.None);

        Assert.Equal(EstadoOperacion.DatosInvalidos, resultado.Estado);
        Assert.Equal(mensaje, resultado.Errores[campo][0]);
        Assert.Null(_mundo.Consultas.UltimoFiltroEquipos);
    }

    [Theory]
    [InlineData("NOMBRE", "DESC", "nombre")]
    [InlineData(" codigo ", "asc", "codigo")]
    [InlineData(null, null, null)]
    public async Task El_orden_valido_se_normaliza_a_la_columna_de_la_lista(string? orden, string? direccion, string? esperado)
    {
        await _mundo.CrearConsultaService().ListarEquiposAsync(
            new FiltroEquipos(null, null, null, 1, 10, Orden: orden, Direccion: direccion), CancellationToken.None);

        Assert.Equal(esperado, _mundo.Consultas.UltimoFiltroEquipos!.Orden);
    }

    [Fact]
    public async Task Una_fecha_inicial_posterior_a_la_final_devuelve_400_en_prestamos_y_en_movimientos()
    {
        var desde = new DateOnly(2026, 11, 20);
        var hasta = new DateOnly(2026, 11, 1);
        var servicio = _mundo.CrearConsultaService();

        var prestamos = await servicio.ListarPrestamosAsync(
            new FiltroPrestamos(null, null, null, desde, hasta, false, 1, 10), _mundo.ActorResponsable, CancellationToken.None);
        var movimientos = await servicio.ListarMovimientosAsync(
            new FiltroMovimientos(null, null, desde, hasta, 1, 10), _mundo.ActorAdministrador, CancellationToken.None);

        Assert.Equal(MensajesValidacion.RangoDeFechasInvalido, prestamos.Errores[CamposFormulario.Desde][0]);
        Assert.Equal(MensajesValidacion.RangoDeFechasInvalido, movimientos.Errores[CamposFormulario.Desde][0]);
    }

    [Fact]
    public async Task La_marca_y_el_texto_de_prestamos_se_recortan_y_el_vacio_queda_sin_filtro()
    {
        await _mundo.CrearConsultaService().ListarEquiposAsync(new FiltroEquipos(null, null, null, 1, 10, Marca: "  Dell "), CancellationToken.None);
        Assert.Equal("Dell", _mundo.Consultas.UltimoFiltroEquipos!.Marca);

        await _mundo.CrearConsultaService().ListarEquiposAsync(new FiltroEquipos(null, null, null, 1, 10, Marca: "  "), CancellationToken.None);
        Assert.Null(_mundo.Consultas.UltimoFiltroEquipos!.Marca);
    }

    [Fact]
    public async Task S10_el_Colaborador_ve_solo_sus_prestamos_aunque_pida_los_de_otro()
    {
        var otro = Guid.NewGuid();

        await _mundo.CrearConsultaService().ListarPrestamosAsync(
            new FiltroPrestamos(null, null, otro, null, null, false, 1, 10), _mundo.ActorColaborador, CancellationToken.None);

        Assert.Equal(_mundo.Colaborador.Id, _mundo.Consultas.UltimoFiltroPrestamos!.UsuarioId);
    }

    [Theory]
    [InlineData(RolUsuario.Administrador)]
    [InlineData(RolUsuario.ResponsableTecnologia)]
    public async Task El_Administrador_y_el_Responsable_ven_los_prestamos_de_cualquiera(RolUsuario rol)
    {
        var otro = Guid.NewGuid();

        await _mundo.CrearConsultaService().ListarPrestamosAsync(
            new FiltroPrestamos(null, null, otro, null, null, false, 1, 10), new Actor(Guid.NewGuid(), rol), CancellationToken.None);

        Assert.Equal(otro, _mundo.Consultas.UltimoFiltroPrestamos!.UsuarioId);
    }

    [Fact]
    public async Task El_Colaborador_no_consulta_los_prestamos_activos_de_todos()
    {
        var resultado = await _mundo.CrearConsultaService().ListarPrestamosAsync(
            new FiltroPrestamos(null, null, null, null, null, true, 1, 10), _mundo.ActorColaborador, CancellationToken.None);

        Assert.Equal(EstadoOperacion.SinPermiso, resultado.Estado);
    }

    [Fact]
    public async Task Un_Colaborador_no_ve_el_prestamo_de_otra_persona_y_recibe_404()
    {
        var equipo = _mundo.Equipos.Sembrar();
        var ajeno = _mundo.SembrarPrestamo(equipo, solicitante: _mundo.Usuarios.Sembrar("otra@innovatech.com.pe"));
        var propio = _mundo.SembrarPrestamo(_mundo.Equipos.Sembrar("INV-0002"));
        var servicio = _mundo.CrearConsultaService();

        var delAjeno = await servicio.ObtenerPrestamoAsync(ajeno.Id, _mundo.ActorColaborador, CancellationToken.None);
        var delPropio = await servicio.ObtenerPrestamoAsync(propio.Id, _mundo.ActorColaborador, CancellationToken.None);

        Assert.Equal(EstadoOperacion.NoEncontrado, delAjeno.Estado);
        Assert.Equal(EstadoOperacion.Exitoso, delPropio.Estado);
    }

    [Fact]
    public async Task Usuarios_dashboard_reportes_y_movimientos_estan_vedados_al_Colaborador()
    {
        var servicio = _mundo.CrearConsultaService();
        var actor = _mundo.ActorColaborador;

        Assert.Equal(EstadoOperacion.SinPermiso, (await servicio.ListarUsuariosAsync(new FiltroUsuarios(null, null, null, null, 1, 10), actor, CancellationToken.None)).Estado);
        Assert.Equal(EstadoOperacion.SinPermiso, (await servicio.ObtenerDashboardAsync(actor, CancellationToken.None)).Estado);
        Assert.Equal(EstadoOperacion.SinPermiso, (await servicio.EquiposPorEstadoAsync(actor, CancellationToken.None)).Estado);
        Assert.Equal(EstadoOperacion.SinPermiso, (await servicio.PrestamosPorAreaAsync(actor, CancellationToken.None)).Estado);
        Assert.Equal(EstadoOperacion.SinPermiso, (await servicio.EquiposMasUtilizadosAsync(null, actor, CancellationToken.None)).Estado);
        Assert.Equal(EstadoOperacion.SinPermiso, (await servicio.ListarMovimientosAsync(new FiltroMovimientos(null, null, null, null, 1, 10), actor, CancellationToken.None)).Estado);
    }

    [Fact]
    public async Task S10_los_movimientos_los_ve_solo_el_Administrador_y_el_Responsable_no()
    {
        var servicio = _mundo.CrearConsultaService();
        var filtro = new FiltroMovimientos(null, null, null, null, 1, 10);

        Assert.Equal(EstadoOperacion.SinPermiso, (await servicio.ListarMovimientosAsync(filtro, _mundo.ActorResponsable, CancellationToken.None)).Estado);
        Assert.Equal(EstadoOperacion.Exitoso, (await servicio.ListarMovimientosAsync(filtro, _mundo.ActorAdministrador, CancellationToken.None)).Estado);
    }

    [Theory]
    [InlineData(null, 10)]
    [InlineData(0, 1)]
    [InlineData(500, 50)]
    public async Task El_limite_de_mas_utilizados_se_acota(int? limite, int esperado)
    {
        await _mundo.CrearConsultaService().EquiposMasUtilizadosAsync(limite, _mundo.ActorResponsable, CancellationToken.None);

        Assert.Equal(esperado, _mundo.Consultas.UltimoLimite);
    }

    [Fact]
    public async Task Un_rol_invalido_en_el_filtro_de_usuarios_da_error_en_el_campo()
    {
        var resultado = await _mundo.CrearConsultaService().ListarUsuariosAsync(
            new FiltroUsuarios(null, "Superusuario", null, null, 1, 10), _mundo.ActorAdministrador, CancellationToken.None);

        Assert.Equal(MensajesValidacion.RolInvalido, resultado.Errores[CamposFormulario.Rol][0]);
    }


    [Theory]
    [InlineData(RolUsuario.Administrador)]
    [InlineData(RolUsuario.Colaborador)]
    public async Task S31_solo_el_Responsable_lista_colaboradores_para_elegir(RolUsuario rol)
    {
        var resultado = await _mundo.CrearConsultaService().ListarColaboradoresAsync(null, new Actor(Guid.NewGuid(), rol), CancellationToken.None);

        Assert.Equal(EstadoOperacion.SinPermiso, resultado.Estado);
    }

    [Fact]
    public async Task S31_el_Responsable_lista_colaboradores()
    {
        var resultado = await _mundo.CrearConsultaService().ListarColaboradoresAsync(" ana ", _mundo.ActorResponsable, CancellationToken.None);

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
    }
}
