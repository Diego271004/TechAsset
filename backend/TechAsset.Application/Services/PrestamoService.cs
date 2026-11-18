using FluentValidation;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;
using TechAsset.Application.Reglas;
using TechAsset.Domain.Common;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Application.Services;

/// <summary>
/// Solicitar, aprobar, rechazar y devolver préstamos. Las reglas RN-01 a RN-04 llegan como estrategias
/// (<see cref="IReglaPrestamo"/>); aprobar cambia el préstamo, el equipo y los movimientos en una sola transacción.
/// </summary>
public sealed class PrestamoService : IPrestamoService
{
    private readonly IValidator<SolicitarPrestamoDto> _validadorSolicitud;
    private readonly IValidator<RegistrarPrestamoDirectoDto> _validadorDirecto;
    private readonly IValidator<RechazarPrestamoDto> _validadorRechazo;
    private readonly IValidator<DevolverPrestamoDto> _validadorDevolucion;
    private readonly IPrestamoRepository _prestamos;
    private readonly IEquipoRepository _equipos;
    private readonly IUsuarioRepository _usuarios;
    private readonly IConsultasRepositorio _consultas;
    private readonly IEnumerable<IReglaPrestamo> _reglas;
    private readonly IUnidadDeTrabajo _unidad;
    private readonly RegistradorDeMovimientos _movimientos;
    private readonly IReloj _reloj;

    public PrestamoService(
        IValidator<SolicitarPrestamoDto> validadorSolicitud,
        IValidator<RegistrarPrestamoDirectoDto> validadorDirecto,
        IValidator<RechazarPrestamoDto> validadorRechazo,
        IValidator<DevolverPrestamoDto> validadorDevolucion,
        IPrestamoRepository prestamos,
        IEquipoRepository equipos,
        IUsuarioRepository usuarios,
        IConsultasRepositorio consultas,
        IEnumerable<IReglaPrestamo> reglas,
        IUnidadDeTrabajo unidad,
        RegistradorDeMovimientos movimientos,
        IReloj reloj)
    {
        _validadorSolicitud = validadorSolicitud;
        _validadorDirecto = validadorDirecto;
        _validadorRechazo = validadorRechazo;
        _validadorDevolucion = validadorDevolucion;
        _prestamos = prestamos;
        _equipos = equipos;
        _usuarios = usuarios;
        _consultas = consultas;
        _reglas = reglas;
        _unidad = unidad;
        _movimientos = movimientos;
        _reloj = reloj;
    }

    public Task<ResultadoOperacion<PrestamoDto>> SolicitarAsync(SolicitarPrestamoDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.EjecutarAsync(
            dto, actor.Rol == RolUsuario.Colaborador, _validadorSolicitud, null,
            async solicitud =>
            {
                var usuario = await _usuarios.ObtenerPorIdAsync(actor.Id, cancellationToken);
                if (usuario is not { Habilitado: true })
                {
                    return ResultadoOperacion<PrestamoDto>.Conflicto(MensajesValidacion.UsuarioDeshabilitado, CodigosRegla.Rn09);
                }
                if (await _equipos.ObtenerPorIdAsync(solicitud.EquipoId!.Value, cancellationToken) is not { } equipo)
                {
                    return EquipoNoEncontrado();
                }

                var prestamo = Prestamo.Solicitar(
                    actor.Id, equipo.Id, solicitud.FechaPrestamo!.Value, solicitud.FechaDevolucion!.Value, _reloj.Hoy, _reloj.Ahora);
                if (await PrimeraReglaIncumplidaAsync(prestamo, equipo, cancellationToken) is { } incumplida)
                {
                    return incumplida;
                }

                _prestamos.Agregar(prestamo);
                _movimientos.Registrar(
                    actor.Id, EntidadMovimiento.Prestamo, prestamo.Id, "Solicitar", null, prestamo.Estado.ToString(), equipo.CodigoPatrimonial);
                await _unidad.GuardarAsync(cancellationToken);
                return await ComoDtoAsync(prestamo.Id, cancellationToken);
            },
            cancellationToken);

    /// <summary>S-31: el Responsable registra el préstamo a nombre de un colaborador y queda Activo con él como aprobador.</summary>
    public Task<ResultadoOperacion<PrestamoDto>> RegistrarDirectoAsync(
        RegistrarPrestamoDirectoDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.EjecutarAsync(
            dto, EsResponsable(actor), _validadorDirecto, null,
            async solicitud =>
            {
                var colaborador = await _usuarios.ObtenerPorIdAsync(solicitud.UsuarioId!.Value, cancellationToken);
                if (colaborador is not { Rol: RolUsuario.Colaborador, Habilitado: true })
                {
                    return ResultadoOperacion<PrestamoDto>.DatosInvalidos(CamposFormulario.UsuarioId, MensajesValidacion.ColaboradorNoEncontrado);
                }
                if (await _equipos.ObtenerPorIdAsync(solicitud.EquipoId!.Value, cancellationToken) is not { } equipo)
                {
                    return EquipoNoEncontrado();
                }

                var prestamo = Prestamo.RegistrarDirecto(
                    colaborador.Id, equipo.Id, solicitud.FechaPrestamo!.Value, solicitud.FechaDevolucion!.Value, actor.Id, equipo,
                    _reloj.Hoy, _reloj.Ahora);
                _prestamos.Agregar(prestamo);
                _movimientos.RegistrarPrestamoYEquipo(
                    actor.Id, prestamo, "RegistrarDirecto", null, equipo, "Prestar", EstadoEquipo.Disponible.ToString());
                return await GuardarAprobacionAsync(prestamo.Id, equipo.Id, cancellationToken);
            },
            cancellationToken);

    public Task<ResultadoOperacion<PrestamoDto>> AprobarAsync(Guid id, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.ComoConflictoAsync(async () =>
        {
            if (!EsResponsable(actor))
            {
                return ResultadoOperacion<PrestamoDto>.SinPermiso();
            }
            var (prestamo, equipo) = await ObtenerConEquipoAsync(id, cancellationToken);
            if (prestamo is null || equipo is null)
            {
                return ResultadoOperacion<PrestamoDto>.NoEncontrado();
            }

            // Un préstamo que ya no está Pendiente lo rechaza la propia entidad (PR-ESTADO); aquí se evalúan las reglas del equipo.
            if (prestamo.Estado == EstadoPrestamo.Pendiente
                && await PrimeraReglaIncumplidaAsync(prestamo, equipo, cancellationToken) is { } incumplida)
            {
                return incumplida;
            }

            var estadoEquipo = equipo.Estado.ToString();
            prestamo.Aprobar(actor.Id, equipo);
            _movimientos.RegistrarPrestamoYEquipo(
                actor.Id, prestamo, "Aprobar", EstadoPrestamo.Pendiente.ToString(), equipo, "Prestar", estadoEquipo);

            return await GuardarAprobacionAsync(prestamo.Id, equipo.Id, cancellationToken);
        });

    public Task<ResultadoOperacion<PrestamoDto>> RechazarAsync(
        Guid id, RechazarPrestamoDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.EjecutarAsync(
            dto, EsResponsable(actor), _validadorRechazo, null,
            async solicitud =>
            {
                if (await _prestamos.ObtenerPorIdAsync(id, cancellationToken) is not { } prestamo)
                {
                    return ResultadoOperacion<PrestamoDto>.NoEncontrado();
                }

                prestamo.Rechazar(actor.Id, solicitud.Motivo);
                _movimientos.Registrar(
                    actor.Id, EntidadMovimiento.Prestamo, prestamo.Id, "Rechazar", EstadoPrestamo.Pendiente.ToString(),
                    prestamo.Estado.ToString(), prestamo.Observacion);
                await _unidad.GuardarAsync(cancellationToken);
                return await ComoDtoAsync(prestamo.Id, cancellationToken);
            },
            cancellationToken);

    public Task<ResultadoOperacion<PrestamoDto>> DevolverAsync(
        Guid id, DevolverPrestamoDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.EjecutarAsync(
            dto, EsResponsable(actor), _validadorDevolucion, d => d with { Observaciones = d.Observaciones?.Trim() },
            async solicitud =>
            {
                var fechaReal = solicitud.FechaDevolucionReal ?? _reloj.Hoy;
                if (fechaReal > _reloj.Hoy)
                {
                    return ResultadoOperacion<PrestamoDto>.DatosInvalidos(
                        CamposFormulario.FechaDevolucionReal, MensajesValidacion.FechaDevolucionRealFutura);
                }

                var (prestamo, equipo) = await ObtenerConEquipoAsync(id, cancellationToken);
                if (prestamo is null || equipo is null)
                {
                    return ResultadoOperacion<PrestamoDto>.NoEncontrado();
                }

                prestamo.Devolver(fechaReal, solicitud.Observaciones, equipo);
                _movimientos.RegistrarPrestamoYEquipo(
                    actor.Id, prestamo, "Devolver", EstadoPrestamo.Activo.ToString(), equipo, "Liberar", EstadoEquipo.Prestado.ToString());
                await _unidad.GuardarAsync(cancellationToken);
                return await ComoDtoAsync(prestamo.Id, cancellationToken);
            },
            cancellationToken);

    private static bool EsResponsable(Actor actor) => actor.Rol == RolUsuario.ResponsableTecnologia;

    private async Task<(Prestamo? Prestamo, Equipo? Equipo)> ObtenerConEquipoAsync(Guid id, CancellationToken cancellationToken)
    {
        var prestamo = await _prestamos.ObtenerPorIdAsync(id, cancellationToken);
        return (prestamo, prestamo is null ? null : await _equipos.ObtenerPorIdAsync(prestamo.EquipoId, cancellationToken));
    }

    private static ResultadoOperacion<PrestamoDto> EquipoNoEncontrado() =>
        ResultadoOperacion<PrestamoDto>.DatosInvalidos(CamposFormulario.EquipoId, MensajesValidacion.EquipoNoEncontrado);

    /// <summary>Confirma la aprobación; si otra aprobación del mismo equipo ganó la carrera, para quien perdió es la regla RN-01.</summary>
    private async Task<ResultadoOperacion<PrestamoDto>> GuardarAprobacionAsync(Guid prestamoId, Guid equipoId, CancellationToken cancellationToken)
    {
        try
        {
            await _unidad.GuardarAsync(cancellationToken);
        }
        catch (ReglaDeNegocioException ex) when (ex.Codigo == CodigosRegla.Concurrencia)
        {
            return await _prestamos.ExistePrestamoActivoAsync(equipoId, cancellationToken)
                ? ResultadoOperacion<PrestamoDto>.Conflicto(MensajesValidacion.EquipoYaPrestado, CodigosRegla.Rn01)
                : ResultadoOperacion<PrestamoDto>.Conflicto(ex);
        }
        return await ComoDtoAsync(prestamoId, cancellationToken);
    }

    private async Task<ResultadoOperacion<PrestamoDto>?> PrimeraReglaIncumplidaAsync(
        Prestamo prestamo, Equipo equipo, CancellationToken cancellationToken)
    {
        var contexto = new ContextoPrestamo(
            prestamo, equipo, await _prestamos.ExistePrestamoActivoAsync(equipo.Id, cancellationToken));
        foreach (var regla in _reglas)
        {
            var resultado = regla.Evaluar(contexto);
            if (!resultado.Cumple)
            {
                return ResultadoOperacion<PrestamoDto>.Conflicto(resultado.Mensaje!, regla.Codigo);
            }
        }
        return null;
    }

    private async Task<ResultadoOperacion<PrestamoDto>> ComoDtoAsync(Guid id, CancellationToken cancellationToken)
    {
        var dto = await _consultas.ObtenerPrestamoAsync(id, _reloj.Hoy, cancellationToken);
        return dto is null ? ResultadoOperacion<PrestamoDto>.NoEncontrado() : ResultadoOperacion<PrestamoDto>.Exitoso(dto);
    }
}
