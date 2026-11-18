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
        ReglasEnServicios.ComoConflictoAsync(async () =>
        {
            ArgumentNullException.ThrowIfNull(dto);
            if (actor.Rol != RolUsuario.Colaborador)
            {
                return ResultadoOperacion<PrestamoDto>.SinPermiso();
            }
            if (ResultadoOperacion<PrestamoDto>.SiNoEsValido(await _validadorSolicitud.ValidateAsync(dto, cancellationToken)) is { } invalido)
            {
                return invalido;
            }

            var usuario = await _usuarios.ObtenerPorIdAsync(actor.Id, cancellationToken);
            if (usuario is not { Habilitado: true })
            {
                return ResultadoOperacion<PrestamoDto>.Conflicto(MensajesValidacion.UsuarioDeshabilitado, CodigosRegla.Rn09);
            }
            if (await _equipos.ObtenerPorIdAsync(dto.EquipoId!.Value, cancellationToken) is not { } equipo)
            {
                return EquipoNoEncontrado();
            }

            var prestamo = Prestamo.Solicitar(
                actor.Id, equipo.Id, dto.FechaPrestamo!.Value, dto.FechaDevolucion!.Value, _reloj.Hoy, _reloj.Ahora);
            if (await PrimeraReglaIncumplidaAsync(prestamo, equipo, cancellationToken) is { } incumplida)
            {
                return incumplida;
            }

            _prestamos.Agregar(prestamo);
            _movimientos.Registrar(
                actor.Id, EntidadMovimiento.Prestamo, prestamo.Id, "Solicitar", null, prestamo.Estado.ToString(), equipo.CodigoPatrimonial);
            await _unidad.GuardarAsync(cancellationToken);
            return await ComoDtoAsync(prestamo.Id, cancellationToken);
        });

    /// <summary>S-31: el Responsable registra el préstamo a nombre de un colaborador y queda Activo con él como aprobador.</summary>
    public Task<ResultadoOperacion<PrestamoDto>> RegistrarDirectoAsync(
        RegistrarPrestamoDirectoDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.ComoConflictoAsync(async () =>
        {
            ArgumentNullException.ThrowIfNull(dto);
            if (actor.Rol != RolUsuario.ResponsableTecnologia)
            {
                return ResultadoOperacion<PrestamoDto>.SinPermiso();
            }
            if (ResultadoOperacion<PrestamoDto>.SiNoEsValido(await _validadorDirecto.ValidateAsync(dto, cancellationToken)) is { } invalido)
            {
                return invalido;
            }

            var colaborador = await _usuarios.ObtenerPorIdAsync(dto.UsuarioId!.Value, cancellationToken);
            if (colaborador is not { Rol: RolUsuario.Colaborador, Habilitado: true })
            {
                return ResultadoOperacion<PrestamoDto>.DatosInvalidos(CamposFormulario.UsuarioId, MensajesValidacion.ColaboradorNoEncontrado);
            }
            if (await _equipos.ObtenerPorIdAsync(dto.EquipoId!.Value, cancellationToken) is not { } equipo)
            {
                return EquipoNoEncontrado();
            }

            var prestamo = Prestamo.RegistrarDirecto(
                colaborador.Id, equipo.Id, dto.FechaPrestamo!.Value, dto.FechaDevolucion!.Value, actor.Id, equipo, _reloj.Hoy, _reloj.Ahora);
            _prestamos.Agregar(prestamo);
            _movimientos.Registrar(
                actor.Id, EntidadMovimiento.Prestamo, prestamo.Id, "RegistrarDirecto", null, prestamo.Estado.ToString(), equipo.CodigoPatrimonial);
            _movimientos.Registrar(
                actor.Id, EntidadMovimiento.Equipo, equipo.Id, "Prestar", EstadoEquipo.Disponible.ToString(), equipo.Estado.ToString(),
                equipo.CodigoPatrimonial);
            return await GuardarAprobacionAsync(prestamo.Id, equipo.Id, cancellationToken);
        });

    public Task<ResultadoOperacion<PrestamoDto>> AprobarAsync(Guid id, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.ComoConflictoAsync(async () =>
        {
            if (actor.Rol != RolUsuario.ResponsableTecnologia)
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
            _movimientos.Registrar(
                actor.Id, EntidadMovimiento.Prestamo, prestamo.Id, "Aprobar", EstadoPrestamo.Pendiente.ToString(), prestamo.Estado.ToString(),
                equipo.CodigoPatrimonial);
            _movimientos.Registrar(
                actor.Id, EntidadMovimiento.Equipo, equipo.Id, "Prestar", estadoEquipo, equipo.Estado.ToString(), equipo.CodigoPatrimonial);

            return await GuardarAprobacionAsync(prestamo.Id, equipo.Id, cancellationToken);
        });

    public Task<ResultadoOperacion<PrestamoDto>> RechazarAsync(
        Guid id, RechazarPrestamoDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.ComoConflictoAsync(async () =>
        {
            ArgumentNullException.ThrowIfNull(dto);
            if (actor.Rol != RolUsuario.ResponsableTecnologia)
            {
                return ResultadoOperacion<PrestamoDto>.SinPermiso();
            }
            if (ResultadoOperacion<PrestamoDto>.SiNoEsValido(await _validadorRechazo.ValidateAsync(dto, cancellationToken)) is { } invalido)
            {
                return invalido;
            }
            var prestamo = await _prestamos.ObtenerPorIdAsync(id, cancellationToken);
            if (prestamo is null)
            {
                return ResultadoOperacion<PrestamoDto>.NoEncontrado();
            }

            prestamo.Rechazar(actor.Id, dto.Motivo);
            _movimientos.Registrar(
                actor.Id, EntidadMovimiento.Prestamo, prestamo.Id, "Rechazar", EstadoPrestamo.Pendiente.ToString(),
                prestamo.Estado.ToString(), prestamo.Observacion);
            await _unidad.GuardarAsync(cancellationToken);
            return await ComoDtoAsync(prestamo.Id, cancellationToken);
        });

    public Task<ResultadoOperacion<PrestamoDto>> DevolverAsync(
        Guid id, DevolverPrestamoDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.ComoConflictoAsync(async () =>
        {
            ArgumentNullException.ThrowIfNull(dto);
            if (actor.Rol != RolUsuario.ResponsableTecnologia)
            {
                return ResultadoOperacion<PrestamoDto>.SinPermiso();
            }

            var solicitud = dto with { Observaciones = dto.Observaciones?.Trim() };
            if (ResultadoOperacion<PrestamoDto>.SiNoEsValido(await _validadorDevolucion.ValidateAsync(solicitud, cancellationToken)) is { } invalido)
            {
                return invalido;
            }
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
            _movimientos.Registrar(
                actor.Id, EntidadMovimiento.Prestamo, prestamo.Id, "Devolver", EstadoPrestamo.Activo.ToString(),
                prestamo.Estado.ToString(), equipo.CodigoPatrimonial);
            _movimientos.Registrar(
                actor.Id, EntidadMovimiento.Equipo, equipo.Id, "Liberar", EstadoEquipo.Prestado.ToString(),
                equipo.Estado.ToString(), equipo.CodigoPatrimonial);
            await _unidad.GuardarAsync(cancellationToken);
            return await ComoDtoAsync(prestamo.Id, cancellationToken);
        });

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
