using FluentValidation;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Common;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Application.Services;

public sealed class EquipoService : IEquipoService
{
    private readonly IValidator<CrearEquipoDto> _validadorCrear;
    private readonly IValidator<ActualizarEquipoDto> _validadorActualizar;
    private readonly IValidator<CambiarEstadoEquipoDto> _validadorEstado;
    private readonly IEquipoRepository _equipos;
    private readonly IPrestamoRepository _prestamos;
    private readonly IUnidadDeTrabajo _unidad;
    private readonly RegistradorDeMovimientos _movimientos;

    public EquipoService(
        IValidator<CrearEquipoDto> validadorCrear,
        IValidator<ActualizarEquipoDto> validadorActualizar,
        IValidator<CambiarEstadoEquipoDto> validadorEstado,
        IEquipoRepository equipos,
        IPrestamoRepository prestamos,
        IUnidadDeTrabajo unidad,
        RegistradorDeMovimientos movimientos)
    {
        _validadorCrear = validadorCrear;
        _validadorActualizar = validadorActualizar;
        _validadorEstado = validadorEstado;
        _equipos = equipos;
        _prestamos = prestamos;
        _unidad = unidad;
        _movimientos = movimientos;
    }

    public Task<ResultadoOperacion<EquipoDto>> RegistrarAsync(CrearEquipoDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.EjecutarAsync(
            dto, PuedeGestionar(actor), _validadorCrear,
            d => d with
            {
                CodigoPatrimonial = CodigoPatrimonial.Normalizar(d.CodigoPatrimonial),
                Nombre = d.Nombre?.Trim(),
                Marca = d.Marca?.Trim(),
            },
            async solicitud =>
            {
                if (await _equipos.ExisteCodigoAsync(solicitud.CodigoPatrimonial!, cancellationToken))
                {
                    return ResultadoOperacion<EquipoDto>.Conflicto(
                        MensajesValidacion.CodigoPatrimonialYaRegistrado, CodigosRegla.Rn07, CamposFormulario.CodigoPatrimonial);
                }

                var equipo = Equipo.Registrar(solicitud.CodigoPatrimonial, solicitud.Nombre, solicitud.Categoria, solicitud.Marca);
                _equipos.Agregar(equipo);
                _movimientos.Registrar(
                    actor.Id, EntidadMovimiento.Equipo, equipo.Id, "Registrar", null, equipo.Estado.ToString(), equipo.CodigoPatrimonial);
                return await _unidad.GuardarYDevolverAsync(equipo.ADto(), cancellationToken);
            },
            cancellationToken);

    public Task<ResultadoOperacion<EquipoDto>> ActualizarAsync(
        Guid id, ActualizarEquipoDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.EjecutarAsync(
            dto, PuedeGestionar(actor), _validadorActualizar,
            d => d with { Nombre = d.Nombre?.Trim(), Marca = d.Marca?.Trim() },
            async solicitud =>
            {
                if (await _equipos.ObtenerPorIdAsync(id, cancellationToken) is not { } equipo)
                {
                    return ResultadoOperacion<EquipoDto>.NoEncontrado();
                }

                equipo.ActualizarDatos(solicitud.Nombre, solicitud.Categoria, solicitud.Marca);
                _movimientos.Registrar(actor.Id, EntidadMovimiento.Equipo, equipo.Id, "Actualizar", null, null, equipo.CodigoPatrimonial);
                return await _unidad.GuardarYDevolverAsync(equipo.ADto(), cancellationToken);
            },
            cancellationToken);

    public Task<ResultadoOperacion<EquipoDto>> CambiarEstadoAsync(
        Guid id, CambiarEstadoEquipoDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.EjecutarAsync(
            dto, PuedeGestionar(actor), _validadorEstado, null,
            async solicitud =>
            {
                if (await _equipos.ObtenerPorIdAsync(id, cancellationToken) is not { } equipo)
                {
                    return ResultadoOperacion<EquipoDto>.NoEncontrado();
                }

                TextosDominio.TryEstadoEquipo(solicitud.Estado, out var nuevo);
                var anterior = equipo.Estado;
                equipo.CambiarEstado(nuevo, await _prestamos.ExistePrestamoActivoAsync(equipo.Id, cancellationToken));
                if (equipo.Estado != anterior)
                {
                    _movimientos.Registrar(
                        actor.Id, EntidadMovimiento.Equipo, equipo.Id, "CambiarEstado", anterior.ToString(), equipo.Estado.ToString(),
                        equipo.CodigoPatrimonial);
                    await _unidad.GuardarAsync(cancellationToken);
                }
                return ResultadoOperacion<EquipoDto>.Exitoso(equipo.ADto());
            },
            cancellationToken);

    private static bool PuedeGestionar(Actor actor) => actor.Rol is RolUsuario.Administrador or RolUsuario.ResponsableTecnologia;
}
