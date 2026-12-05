using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Tests.Fakes;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Application.Tests.Services;

public class PrestamoServiceTests
{
    private readonly Mundo _mundo = new();
    private DateOnly Hoy => _mundo.Reloj.Hoy;

    private SolicitarPrestamoDto Solicitud(Equipo equipo, int dias = 7) => new(equipo.Id, Hoy, Hoy.AddDays(dias));

    private Task<ResultadoOperacion<PrestamoDto>> Solicitar(SolicitarPrestamoDto dto, Actor? actor = null) =>
        _mundo.CrearPrestamoService().SolicitarAsync(dto, actor ?? _mundo.ActorColaborador, CancellationToken.None);

    private Task<ResultadoOperacion<PrestamoDto>> Aprobar(Prestamo prestamo, Actor? actor = null) =>
        _mundo.CrearPrestamoService().AprobarAsync(prestamo.Id, actor ?? _mundo.ActorResponsable, CancellationToken.None);

    private Task<ResultadoOperacion<PrestamoDto>> Devolver(Prestamo prestamo, string? observaciones, DateOnly? fecha = null, Actor? actor = null) =>
        _mundo.CrearPrestamoService().DevolverAsync(
            prestamo.Id, new DevolverPrestamoDto(fecha ?? Hoy, observaciones), actor ?? _mundo.ActorResponsable, CancellationToken.None);

    // ------------------------------------------------------------------ solicitar (RF-09)

    [Fact]
    public async Task Solicitar_deja_el_prestamo_Pendiente_a_nombre_del_colaborador_sin_tocar_el_equipo()
    {
        var equipo = _mundo.Equipos.Sembrar();

        var resultado = await Solicitar(Solicitud(equipo));

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
        Assert.Equal(("Pendiente", _mundo.Colaborador.Id), (resultado.Valor!.Estado, resultado.Valor.UsuarioId));
        Assert.Null(resultado.Valor.AprobadoPorId);
        Assert.Equal(EstadoEquipo.Disponible, equipo.Estado);
        Assert.Equal("Solicitar", Assert.Single(_mundo.Movimientos.Movimientos).Accion);
    }

    [Fact]
    public async Task RN05_el_responsable_del_prestamo_es_el_colaborador_de_la_sesion_aunque_el_cuerpo_diga_otra_cosa()
    {
        var equipo = _mundo.Equipos.Sembrar();

        var resultado = await Solicitar(Solicitud(equipo)); // el DTO no tiene campo de usuario: lo toma el servicio del token

        Assert.Equal(_mundo.Colaborador.Id, _mundo.Prestamos.Prestamos.Single().UsuarioId);
        Assert.Equal(resultado.Valor!.UsuarioId, _mundo.Colaborador.Id);
    }

    [Theory]
    [InlineData(RolUsuario.Administrador)]
    [InlineData(RolUsuario.ResponsableTecnologia)]
    public async Task Solo_el_Colaborador_solicita(RolUsuario rol)
    {
        var equipo = _mundo.Equipos.Sembrar();

        var resultado = await Solicitar(Solicitud(equipo), new Actor(Guid.NewGuid(), rol));

        Assert.Equal(EstadoOperacion.SinPermiso, resultado.Estado);
        Assert.Empty(_mundo.Prestamos.Prestamos);
    }

    [Fact]
    public async Task Un_colaborador_deshabilitado_no_solicita()
    {
        var equipo = _mundo.Equipos.Sembrar();
        var deshabilitado = _mundo.Usuarios.Sembrar("miguel.soto@innovatech.com.pe", habilitado: false);

        var resultado = await Solicitar(Solicitud(equipo), Mundo.ComoActor(deshabilitado));

        Assert.Equal((EstadoOperacion.Conflicto, MensajesValidacion.UsuarioDeshabilitado), (resultado.Estado, resultado.Mensaje));
    }

    [Fact]
    public async Task Solicitar_sin_datos_devuelve_un_error_por_campo()
    {
        var resultado = await Solicitar(new SolicitarPrestamoDto(null, null, null));

        Assert.Equal(MensajesValidacion.EquipoVacio, resultado.Errores[CamposFormulario.EquipoId][0]);
        Assert.Equal(MensajesValidacion.FechaPrestamoVacia, resultado.Errores[CamposFormulario.FechaPrestamo][0]);
        Assert.Equal(MensajesValidacion.FechaDevolucionVacia, resultado.Errores[CamposFormulario.FechaDevolucion][0]);
    }

    [Theory]
    [InlineData(0)] // el mismo día
    [InlineData(-1)] // un día antes
    public async Task RN04_la_devolucion_debe_ser_posterior_al_prestamo(int dias)
    {
        var equipo = _mundo.Equipos.Sembrar();

        var resultado = await Solicitar(Solicitud(equipo, dias));

        Assert.Equal(EstadoOperacion.DatosInvalidos, resultado.Estado);
        Assert.Equal(MensajesValidacion.FechaDevolucionNoPosterior, resultado.Errores[CamposFormulario.FechaDevolucion][0]);
    }

    [Fact]
    public async Task RN04_un_dia_despues_es_valido()
    {
        var equipo = _mundo.Equipos.Sembrar();

        var resultado = await Solicitar(Solicitud(equipo, 1));

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
    }

    [Fact]
    public async Task La_fecha_de_prestamo_no_puede_ser_anterior_a_hoy()
    {
        var equipo = _mundo.Equipos.Sembrar();

        var resultado = await Solicitar(new SolicitarPrestamoDto(equipo.Id, Hoy.AddDays(-1), Hoy.AddDays(3)));

        Assert.Equal(MensajesValidacion.FechaPrestamoPasada, resultado.Errores[CamposFormulario.FechaPrestamo][0]);
    }

    [Fact]
    public async Task Un_equipo_inexistente_da_error_en_el_campo_equipo()
    {
        var resultado = await Solicitar(new SolicitarPrestamoDto(Guid.NewGuid(), Hoy, Hoy.AddDays(3)));

        Assert.Equal(MensajesValidacion.EquipoNoEncontrado, resultado.Errores[CamposFormulario.EquipoId][0]);
    }

    [Theory]
    [InlineData(EstadoEquipo.Prestado, CodigosRegla.Rn01)]
    [InlineData(EstadoEquipo.Mantenimiento, CodigosRegla.Rn02)]
    [InlineData(EstadoEquipo.Baja, CodigosRegla.Rn03)]
    public async Task No_se_solicita_un_equipo_que_no_esta_Disponible(EstadoEquipo estado, string codigo)
    {
        var equipo = _mundo.Equipos.Sembrar(estado: estado == EstadoEquipo.Prestado ? EstadoEquipo.Disponible : estado);
        if (estado == EstadoEquipo.Prestado)
        {
            _mundo.SembrarPrestamo(equipo, EstadoPrestamo.Activo, _mundo.Usuarios.Sembrar("otra@innovatech.com.pe")); // deja el equipo Prestado
        }

        var resultado = await Solicitar(Solicitud(equipo));

        Assert.Equal((EstadoOperacion.Conflicto, codigo), (resultado.Estado, resultado.Codigo));
    }

    // ------------------------------------------------------------------ aprobar (RF-09, RN-01 a RN-03)

    [Fact]
    public async Task Aprobar_cambia_prestamo_y_equipo_y_registra_dos_movimientos_en_un_solo_guardado()
    {
        var equipo = _mundo.Equipos.Sembrar();
        var prestamo = _mundo.SembrarPrestamo(equipo);

        var resultado = await Aprobar(prestamo);

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
        Assert.Equal(("Activo", _mundo.Responsable.Id), (resultado.Valor!.Estado, resultado.Valor.AprobadoPorId));
        Assert.Equal(EstadoEquipo.Prestado, equipo.Estado);
        Assert.Equal(["Aprobar", "Prestar"], _mundo.Movimientos.Movimientos.Select(m => m.Accion).ToArray());
        Assert.Equal(1, _mundo.Unidad.Guardados); // una sola confirmación = una sola transacción
    }

    [Fact]
    public async Task S10_el_Administrador_no_aprueba_prestamos()
    {
        var prestamo = _mundo.SembrarPrestamo(_mundo.Equipos.Sembrar());

        var resultado = await Aprobar(prestamo, _mundo.ActorAdministrador);

        Assert.Equal(EstadoOperacion.SinPermiso, resultado.Estado);
        Assert.Equal(EstadoPrestamo.Pendiente, prestamo.Estado);
    }

    [Fact]
    public async Task Un_Colaborador_no_aprueba_prestamos()
    {
        var prestamo = _mundo.SembrarPrestamo(_mundo.Equipos.Sembrar());

        var resultado = await Aprobar(prestamo, _mundo.ActorColaborador);

        Assert.Equal(EstadoOperacion.SinPermiso, resultado.Estado);
    }

    [Fact]
    public async Task RN01_el_segundo_prestamo_del_mismo_equipo_no_se_aprueba_mientras_el_primero_sigue_activo()
    {
        var equipo = _mundo.Equipos.Sembrar();
        var primero = _mundo.SembrarPrestamo(equipo);
        var segundo = _mundo.SembrarPrestamo(equipo, solicitante: _mundo.Usuarios.Sembrar("otra@innovatech.com.pe"));

        var uno = await Aprobar(primero);
        var dos = await Aprobar(segundo);

        Assert.Equal(EstadoOperacion.Exitoso, uno.Estado);
        Assert.Equal((EstadoOperacion.Conflicto, CodigosRegla.Rn01, MensajesValidacion.EquipoYaPrestado), (dos.Estado, dos.Codigo, dos.Mensaje));
        Assert.Equal(EstadoPrestamo.Pendiente, segundo.Estado);
    }

    [Fact]
    public async Task RN01_si_la_base_detecta_el_segundo_activo_primero_el_resultado_es_el_mismo_409()
    {
        var prestamo = _mundo.SembrarPrestamo(_mundo.Equipos.Sembrar());
        _mundo.Unidad.FalloAlGuardar = new ReglaDeNegocioException(CodigosRegla.Rn01, MensajesValidacion.EquipoYaPrestado);

        var resultado = await Aprobar(prestamo);

        Assert.Equal((EstadoOperacion.Conflicto, CodigosRegla.Rn01), (resultado.Estado, resultado.Codigo));
    }

    [Fact]
    public async Task Un_conflicto_de_version_del_equipo_con_otro_activo_se_informa_como_RN01()
    {
        var equipo = _mundo.Equipos.Sembrar();
        var prestamo = _mundo.SembrarPrestamo(equipo);
        _mundo.SembrarPrestamo(equipo, EstadoPrestamo.Activo, _mundo.Usuarios.Sembrar("otra@innovatech.com.pe")); // ya hay un Activo (equipo Prestado)
        _mundo.Unidad.FalloAlGuardar = new ReglaDeNegocioException(CodigosRegla.Concurrencia, MensajesValidacion.EquipoCambioConcurrente);

        // Las reglas lo detienen antes de guardar: aquí se comprueba el camino de la regla, no el de la base.
        var resultado = await Aprobar(prestamo);

        Assert.Equal(CodigosRegla.Rn01, resultado.Codigo);
    }

    [Fact]
    public async Task RN02_no_se_aprueba_un_equipo_en_mantenimiento()
    {
        var equipo = _mundo.Equipos.Sembrar();
        var prestamo = _mundo.SembrarPrestamo(equipo);
        equipo.CambiarEstado(EstadoEquipo.Mantenimiento, false);

        var resultado = await Aprobar(prestamo);

        Assert.Equal((EstadoOperacion.Conflicto, CodigosRegla.Rn02, MensajesValidacion.EquipoEnMantenimiento), (resultado.Estado, resultado.Codigo, resultado.Mensaje));
        Assert.Empty(_mundo.Movimientos.Movimientos);
    }

    [Fact]
    public async Task RN03_no_se_aprueba_un_equipo_dado_de_baja()
    {
        var equipo = _mundo.Equipos.Sembrar();
        var prestamo = _mundo.SembrarPrestamo(equipo);
        equipo.CambiarEstado(EstadoEquipo.Baja, false);

        var resultado = await Aprobar(prestamo);

        Assert.Equal((EstadoOperacion.Conflicto, CodigosRegla.Rn03), (resultado.Estado, resultado.Codigo));
    }

    [Fact]
    public async Task Aprobar_un_prestamo_que_ya_no_esta_Pendiente_es_409()
    {
        var prestamo = _mundo.SembrarPrestamo(_mundo.Equipos.Sembrar(), EstadoPrestamo.Rechazado);

        var resultado = await Aprobar(prestamo);

        Assert.Equal((EstadoOperacion.Conflicto, CodigosRegla.EstadoDePrestamo), (resultado.Estado, resultado.Codigo));
    }

    [Fact]
    public async Task Aprobar_un_prestamo_inexistente_es_404()
    {
        var resultado = await _mundo.CrearPrestamoService().AprobarAsync(Guid.NewGuid(), _mundo.ActorResponsable, CancellationToken.None);

        Assert.Equal(EstadoOperacion.NoEncontrado, resultado.Estado);
    }

    // ------------------------------------------------------------------ rechazar

    [Fact]
    public async Task Rechazar_guarda_el_motivo_y_deja_el_equipo_intacto()
    {
        var equipo = _mundo.Equipos.Sembrar();
        var prestamo = _mundo.SembrarPrestamo(equipo);

        var resultado = await _mundo.CrearPrestamoService().RechazarAsync(
            prestamo.Id, new RechazarPrestamoDto("Sin sustento de uso."), _mundo.ActorResponsable, CancellationToken.None);

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
        Assert.Equal(("Rechazado", "Sin sustento de uso."), (resultado.Valor!.Estado, resultado.Valor.Observacion));
        Assert.Equal(EstadoEquipo.Disponible, equipo.Estado);
    }

    [Fact]
    public async Task Solo_el_Responsable_rechaza()
    {
        var prestamo = _mundo.SembrarPrestamo(_mundo.Equipos.Sembrar());

        var resultado = await _mundo.CrearPrestamoService().RechazarAsync(
            prestamo.Id, new RechazarPrestamoDto(null), _mundo.ActorAdministrador, CancellationToken.None);

        Assert.Equal(EstadoOperacion.SinPermiso, resultado.Estado);
    }

    // ------------------------------------------------------------------ devolver (RF-10, RN-04, RN-10)

    [Fact]
    public async Task RN10_la_devolucion_sin_observaciones_se_rechaza_con_error_en_el_campo()
    {
        var equipo = _mundo.Equipos.Sembrar();
        var prestamo = _mundo.SembrarPrestamo(equipo, EstadoPrestamo.Activo);

        var resultado = await Devolver(prestamo, "   ");

        Assert.Equal(MensajesValidacion.ObservacionesVacias, resultado.Errores[CamposFormulario.Observaciones][0]);
        Assert.Equal(EstadoPrestamo.Activo, prestamo.Estado);
        Assert.Equal(EstadoEquipo.Prestado, equipo.Estado);
    }

    [Fact]
    public async Task Devolver_deja_el_prestamo_Devuelto_el_equipo_Disponible_y_dos_movimientos()
    {
        var equipo = _mundo.Equipos.Sembrar();
        var prestamo = _mundo.SembrarPrestamo(equipo, EstadoPrestamo.Activo);

        var resultado = await Devolver(prestamo, "  Entregado con cargador. ");

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
        Assert.Equal(("Devuelto", "Entregado con cargador.", Hoy), (resultado.Valor!.Estado, resultado.Valor.Observacion, resultado.Valor.FechaDevolucionReal));
        Assert.Equal(EstadoEquipo.Disponible, equipo.Estado);
        Assert.Equal(["Devolver", "Liberar"], _mundo.Movimientos.Movimientos.Select(m => m.Accion).ToArray());
    }

    [Fact]
    public async Task La_devolucion_sin_fecha_real_se_rechaza_con_error_en_el_campo()
    {
        var equipo = _mundo.Equipos.Sembrar();
        var prestamo = _mundo.SembrarPrestamo(equipo, EstadoPrestamo.Activo);

        var resultado = await _mundo.CrearPrestamoService().DevolverAsync(
            prestamo.Id, new DevolverPrestamoDto(null, "Entregado completo."), _mundo.ActorResponsable, CancellationToken.None);

        Assert.Equal(MensajesValidacion.FechaDevolucionVacia, resultado.Errores[CamposFormulario.FechaDevolucionReal][0]);
        Assert.Equal((EstadoPrestamo.Activo, EstadoEquipo.Prestado), (prestamo.Estado, equipo.Estado));
    }

    [Fact]
    public async Task La_devolucion_real_puede_ser_el_mismo_dia_del_prestamo()
    {
        var prestamo = _mundo.SembrarPrestamo(_mundo.Equipos.Sembrar(), EstadoPrestamo.Activo);

        var resultado = await Devolver(prestamo, "Devuelto el mismo día.", Hoy);

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
    }

    [Fact]
    public async Task La_devolucion_real_no_puede_ser_posterior_a_hoy()
    {
        var prestamo = _mundo.SembrarPrestamo(_mundo.Equipos.Sembrar(), EstadoPrestamo.Activo);

        var resultado = await Devolver(prestamo, "Con fecha futura.", Hoy.AddDays(1));

        Assert.Equal(MensajesValidacion.FechaDevolucionRealFutura, resultado.Errores[CamposFormulario.FechaDevolucionReal][0]);
    }

    [Fact]
    public async Task La_devolucion_real_no_puede_ser_anterior_al_prestamo()
    {
        var prestamo = _mundo.SembrarPrestamo(_mundo.Equipos.Sembrar(), EstadoPrestamo.Activo);

        var resultado = await Devolver(prestamo, "Con fecha anterior.", Hoy.AddDays(-1));

        Assert.Equal((EstadoOperacion.Conflicto, CodigosRegla.Rn04), (resultado.Estado, resultado.Codigo));
    }

    [Fact]
    public async Task Solo_se_devuelve_un_prestamo_Activo()
    {
        var prestamo = _mundo.SembrarPrestamo(_mundo.Equipos.Sembrar());

        var resultado = await Devolver(prestamo, "Aún pendiente.");

        Assert.Equal((EstadoOperacion.Conflicto, MensajesValidacion.PrestamoSoloActivoSeDevuelve), (resultado.Estado, resultado.Mensaje));
    }

    [Fact]
    public async Task Solo_el_Responsable_registra_devoluciones()
    {
        var prestamo = _mundo.SembrarPrestamo(_mundo.Equipos.Sembrar(), EstadoPrestamo.Activo);

        var resultado = await Devolver(prestamo, "Intento de un Administrador.", actor: _mundo.ActorAdministrador);

        Assert.Equal(EstadoOperacion.SinPermiso, resultado.Estado);
    }


    // ------------------------------------------------------------------ registro directo del Responsable (S-31)

    private Task<ResultadoOperacion<PrestamoDto>> Directo(Guid? usuarioId, Guid? equipoId, int dias = 5, Actor? actor = null) =>
        _mundo.CrearPrestamoService().RegistrarDirectoAsync(
            new RegistrarPrestamoDirectoDto(usuarioId, equipoId, Hoy, Hoy.AddDays(dias)), actor ?? _mundo.ActorResponsable, CancellationToken.None);

    [Fact]
    public async Task S31_el_Responsable_registra_un_prestamo_a_nombre_de_un_colaborador_y_queda_Activo_con_el_como_aprobador()
    {
        var equipo = _mundo.Equipos.Sembrar();

        var resultado = await Directo(_mundo.Colaborador.Id, equipo.Id);

        Assert.Equal(EstadoOperacion.Exitoso, resultado.Estado);
        Assert.Equal(("Activo", _mundo.Colaborador.Id, _mundo.Responsable.Id), (resultado.Valor!.Estado, resultado.Valor.UsuarioId, resultado.Valor.AprobadoPorId));
        Assert.Equal(EstadoEquipo.Prestado, equipo.Estado);
        Assert.Equal(["RegistrarDirecto", "Prestar"], _mundo.Movimientos.Movimientos.Select(m => m.Accion).ToArray());
        Assert.Equal(1, _mundo.Unidad.Guardados);
    }

    [Theory]
    [InlineData(RolUsuario.Administrador)]
    [InlineData(RolUsuario.Colaborador)]
    public async Task S31_solo_el_Responsable_registra_prestamos_directos(RolUsuario rol)
    {
        var equipo = _mundo.Equipos.Sembrar();

        var resultado = await Directo(_mundo.Colaborador.Id, equipo.Id, actor: new Actor(Guid.NewGuid(), rol));

        Assert.Equal(EstadoOperacion.SinPermiso, resultado.Estado);
        Assert.Empty(_mundo.Prestamos.Prestamos);
    }

    [Fact]
    public async Task S31_sin_datos_devuelve_un_error_por_campo_incluido_el_colaborador()
    {
        var resultado = await _mundo.CrearPrestamoService().RegistrarDirectoAsync(
            new RegistrarPrestamoDirectoDto(null, null, null, null), _mundo.ActorResponsable, CancellationToken.None);

        Assert.Equal(MensajesValidacion.ColaboradorVacio, resultado.Errores[CamposFormulario.UsuarioId][0]);
        Assert.Equal(MensajesValidacion.EquipoVacio, resultado.Errores[CamposFormulario.EquipoId][0]);
        Assert.Equal(MensajesValidacion.FechaPrestamoVacia, resultado.Errores[CamposFormulario.FechaPrestamo][0]);
        Assert.Equal(MensajesValidacion.FechaDevolucionVacia, resultado.Errores[CamposFormulario.FechaDevolucion][0]);
    }

    [Fact]
    public async Task S31_el_destinatario_debe_ser_un_colaborador_habilitado_que_exista()
    {
        var equipo = _mundo.Equipos.Sembrar();
        var deshabilitado = _mundo.Usuarios.Sembrar("miguel.soto@innovatech.com.pe", habilitado: false);

        foreach (var id in new[] { Guid.NewGuid(), deshabilitado.Id, _mundo.Responsable.Id, _mundo.Administrador.Id })
        {
            var resultado = await Directo(id, equipo.Id);

            Assert.Equal(MensajesValidacion.ColaboradorNoEncontrado, resultado.Errores[CamposFormulario.UsuarioId][0]);
        }
        Assert.Empty(_mundo.Prestamos.Prestamos);
        Assert.Equal(EstadoEquipo.Disponible, equipo.Estado);
    }

    [Theory]
    [InlineData(EstadoEquipo.Prestado, CodigosRegla.Rn01)]
    [InlineData(EstadoEquipo.Mantenimiento, CodigosRegla.Rn02)]
    [InlineData(EstadoEquipo.Baja, CodigosRegla.Rn03)]
    public async Task S31_RN01_a_RN03_el_registro_directo_sobre_un_equipo_no_disponible_es_409(EstadoEquipo estado, string codigo)
    {
        var equipo = _mundo.Equipos.Sembrar(estado: estado == EstadoEquipo.Prestado ? EstadoEquipo.Disponible : estado);
        if (estado == EstadoEquipo.Prestado)
        {
            _mundo.SembrarPrestamo(equipo, EstadoPrestamo.Activo, _mundo.Usuarios.Sembrar("otra@innovatech.com.pe"));
        }
        var movimientos = _mundo.Movimientos.Movimientos.Count;

        var resultado = await Directo(_mundo.Colaborador.Id, equipo.Id);

        Assert.Equal((EstadoOperacion.Conflicto, codigo), (resultado.Estado, resultado.Codigo));
        Assert.Equal(movimientos, _mundo.Movimientos.Movimientos.Count);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public async Task S31_RN04_la_devolucion_debe_ser_posterior_al_prestamo(int dias)
    {
        var equipo = _mundo.Equipos.Sembrar();

        var resultado = await Directo(_mundo.Colaborador.Id, equipo.Id, dias);

        Assert.Equal(MensajesValidacion.FechaDevolucionNoPosterior, resultado.Errores[CamposFormulario.FechaDevolucion][0]);
    }

    [Fact]
    public async Task S31_si_la_base_detecta_que_otra_aprobacion_gano_la_carrera_responde_RN01()
    {
        var equipo = _mundo.Equipos.Sembrar();
        _mundo.Unidad.FalloAlGuardar = new ReglaDeNegocioException(CodigosRegla.Rn01, MensajesValidacion.EquipoYaPrestado);

        var resultado = await Directo(_mundo.Colaborador.Id, equipo.Id);

        Assert.Equal((EstadoOperacion.Conflicto, CodigosRegla.Rn01), (resultado.Estado, resultado.Codigo));
    }
}
