using FluentValidation;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Application.Interfaces;
using TechAsset.Domain.Common;
using TechAsset.Domain.Entities;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Application.Services;

public sealed class UsuarioService : IUsuarioService
{
    private readonly IValidator<CrearUsuarioDto> _validadorCrear;
    private readonly IValidator<ActualizarUsuarioDto> _validadorActualizar;
    private readonly IValidator<CambiarEstadoUsuarioDto> _validadorEstado;
    private readonly IUsuarioRepository _usuarios;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IUnidadDeTrabajo _unidad;
    private readonly RegistradorDeMovimientos _movimientos;

    public UsuarioService(
        IValidator<CrearUsuarioDto> validadorCrear,
        IValidator<ActualizarUsuarioDto> validadorActualizar,
        IValidator<CambiarEstadoUsuarioDto> validadorEstado,
        IUsuarioRepository usuarios,
        IPasswordHasher passwordHasher,
        IUnidadDeTrabajo unidad,
        RegistradorDeMovimientos movimientos)
    {
        _validadorCrear = validadorCrear;
        _validadorActualizar = validadorActualizar;
        _validadorEstado = validadorEstado;
        _usuarios = usuarios;
        _passwordHasher = passwordHasher;
        _unidad = unidad;
        _movimientos = movimientos;
    }

    public Task<ResultadoOperacion<UsuarioDto>> CrearAsync(CrearUsuarioDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.EjecutarAsync(
            dto, EsAdministrador(actor), _validadorCrear,
            d => d with
            {
                Nombres = d.Nombres?.Trim(),
                Apellidos = d.Apellidos?.Trim(),
                Area = d.Area?.Trim(),
                Correo = CorreoHelper.Normalizar(d.Correo),
            },
            async solicitud =>
            {
                if (await _usuarios.ObtenerPorCorreoAsync(solicitud.Correo!, cancellationToken) is not null)
                {
                    return ResultadoOperacion<UsuarioDto>.Conflicto(
                        MensajesValidacion.CorreoYaRegistrado, CodigosRegla.Rn08, CamposFormulario.Correo);
                }

                TextosDominio.TryRol(solicitud.Rol, out var rol);
                var usuario = Usuario.Crear(
                    solicitud.Nombres, solicitud.Apellidos, solicitud.Correo, solicitud.Area, rol,
                    _passwordHasher.Hash(solicitud.Contrasena!), solicitud.Habilitado ?? true);

                _usuarios.Agregar(usuario);
                _movimientos.Registrar(actor.Id, EntidadMovimiento.Usuario, usuario.Id, "Crear", null, Estado(usuario), $"Rol {rol}");
                return await _unidad.GuardarYDevolverAsync(usuario.ADto(), cancellationToken);
            },
            cancellationToken);

    public Task<ResultadoOperacion<UsuarioDto>> ActualizarAsync(
        Guid id, ActualizarUsuarioDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.EjecutarAsync(
            dto, EsAdministrador(actor), _validadorActualizar,
            d => d with { Nombres = d.Nombres?.Trim(), Apellidos = d.Apellidos?.Trim(), Area = d.Area?.Trim() },
            async solicitud =>
            {
                if (await _usuarios.ObtenerPorIdAsync(id, cancellationToken) is not { } usuario)
                {
                    return ResultadoOperacion<UsuarioDto>.NoEncontrado();
                }

                TextosDominio.TryRol(solicitud.Rol, out var rol);
                if (usuario.Rol == RolUsuario.Administrador && rol != RolUsuario.Administrador && usuario.Habilitado
                    && await _usuarios.ContarAdministradoresHabilitadosAsync(cancellationToken) <= 1)
                {
                    return ResultadoOperacion<UsuarioDto>.Conflicto(
                        MensajesValidacion.UltimoAdministradorActivo, CodigosRegla.Rn09, CamposFormulario.Rol);
                }

                usuario.ActualizarDatos(solicitud.Nombres, solicitud.Apellidos, solicitud.Area, rol);
                _movimientos.Registrar(actor.Id, EntidadMovimiento.Usuario, usuario.Id, "Actualizar", null, null, $"Rol {rol}");
                return await _unidad.GuardarYDevolverAsync(usuario.ADto(), cancellationToken);
            },
            cancellationToken);

    public Task<ResultadoOperacion<UsuarioDto>> CambiarEstadoAsync(
        Guid id, CambiarEstadoUsuarioDto dto, Actor actor, CancellationToken cancellationToken) =>
        ReglasEnServicios.EjecutarAsync(
            dto, EsAdministrador(actor), _validadorEstado, null,
            async solicitud =>
            {
                var usuario = await _usuarios.ObtenerPorIdAsync(id, cancellationToken);
                var quien = await _usuarios.ObtenerPorIdAsync(actor.Id, cancellationToken);
                if (usuario is null)
                {
                    return ResultadoOperacion<UsuarioDto>.NoEncontrado();
                }
                if (quien is null)
                {
                    return ResultadoOperacion<UsuarioDto>.SinPermiso();
                }

                var anterior = Estado(usuario);
                if (solicitud.Habilitado == true)
                {
                    usuario.Habilitar(quien);
                }
                else
                {
                    var esUltimo = usuario.Rol == RolUsuario.Administrador && usuario.Habilitado
                        && await _usuarios.ContarAdministradoresHabilitadosAsync(cancellationToken) <= 1;
                    usuario.Deshabilitar(quien, esUltimo);
                }

                if (Estado(usuario) != anterior)
                {
                    _movimientos.Registrar(
                        actor.Id, EntidadMovimiento.Usuario, usuario.Id, usuario.Habilitado ? "Habilitar" : "Deshabilitar",
                        anterior, Estado(usuario));
                    await _unidad.GuardarAsync(cancellationToken);
                }
                return ResultadoOperacion<UsuarioDto>.Exitoso(usuario.ADto());
            },
            cancellationToken);

    private static bool EsAdministrador(Actor actor) => actor.Rol == RolUsuario.Administrador;

    private static string Estado(Usuario usuario) => usuario.Habilitado ? "Habilitado" : "Deshabilitado";
}
