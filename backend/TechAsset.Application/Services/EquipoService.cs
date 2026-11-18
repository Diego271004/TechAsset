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
        ReglasEnServicios.ComoConflictoAsync(async () =>
        {
            ArgumentNullException.ThrowIfNull(dto);
            if (!PuedeGestionar(actor))
            {
                return ResultadoOperacion<EquipoDto>.SinPermiso();
            }

            var solicitud = dto with
            {
                CodigoPatrimonial = CodigoPatrimonial.Normalizar(dto.CodigoPatrimonial),
                Nombre = dto.Nombre?.Trim(),
                Marca = dto.Marca?.Trim(),
            };
            if (ResultadoOperacion<EquipoDto>.SiNoEsValido(await _validadorCrear.ValidateAsync(solicitud, cancellationToken)) is { } invalido)
            {
                return invalido;
            }
            if (await _equipos.ExisteCodigoAsync(solicitud.CodigoPatrimonial!, cancellationToken))
            {
                return ResultadoOperacion<EquipoDto>.Conflicto(
                    MensajesValidacion.CodigoPatrimonialYaRegistrado, CodigosRegla.Rn07, CamposFormulario.CodigoPatrimonial);
            }

            var equipo = Equipo.Registrar(solicitud.CodigoPatrimonial, solicitud.Nombre, solicitud.Categoria, solicitud.Marca);
            _equipos.Agregar(equipo);
            _movimientos.Registrar(
                actor.Id, EntidadMovimiento.Equipo, equipo.Id, "Registrar", null, equipo.Estado.ToString(), equipo.CodigoPatrimonial);
            await _unidad.GuardarAsync(cancellationToken);
            return ResultadoOperacion<EquipoDto>.Exitoso(equipo.ADto());
        });

    public Task<ResultadoOperacion<EquipoDto>> ActualizarAsync(
        Guid id, ActualizarEquipoDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.ComoConflictoAsync(async () =>
        {
            ArgumentNullException.ThrowIfNull(dto);
            if (!PuedeGestionar(actor))
            {
                return ResultadoOperacion<EquipoDto>.SinPermiso();
            }

            var solicitud = dto with { Nombre = dto.Nombre?.Trim(), Marca = dto.Marca?.Trim() };
            if (ResultadoOperacion<EquipoDto>.SiNoEsValido(await _validadorActualizar.ValidateAsync(solicitud, cancellationToken)) is { } invalido)
            {
                return invalido;
            }
            var equipo = await _equipos.ObtenerPorIdAsync(id, cancellationToken);
            if (equipo is null)
            {
                return ResultadoOperacion<EquipoDto>.NoEncontrado();
            }

            equipo.ActualizarDatos(solicitud.Nombre, solicitud.Categoria, solicitud.Marca);
            _movimientos.Registrar(actor.Id, EntidadMovimiento.Equipo, equipo.Id, "Actualizar", null, null, equipo.CodigoPatrimonial);
            await _unidad.GuardarAsync(cancellationToken);
            return ResultadoOperacion<EquipoDto>.Exitoso(equipo.ADto());
        });

    public Task<ResultadoOperacion<EquipoDto>> CambiarEstadoAsync(
        Guid id, CambiarEstadoEquipoDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.ComoConflictoAsync(async () =>
        {
            ArgumentNullException.ThrowIfNull(dto);
            if (!PuedeGestionar(actor))
            {
                return ResultadoOperacion<EquipoDto>.SinPermiso();
            }
            if (ResultadoOperacion<EquipoDto>.SiNoEsValido(await _validadorEstado.ValidateAsync(dto, cancellationToken)) is { } invalido)
            {
                return invalido;
            }
            var equipo = await _equipos.ObtenerPorIdAsync(id, cancellationToken);
            if (equipo is null)
            {
                return ResultadoOperacion<EquipoDto>.NoEncontrado();
            }

            TextosDominio.TryEstadoEquipo(dto.Estado, out var nuevo);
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
        });

    private static bool PuedeGestionar(Actor actor) => actor.Rol is RolUsuario.Administrador or RolUsuario.ResponsableTecnologia;
}
