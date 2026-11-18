using TechAsset.Domain.Common;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Domain.Entities;

/// <summary>
/// Persona que usa el sistema. El correo se guarda normalizado (RN-08) y el estado solo cambia con
/// <see cref="Deshabilitar"/> y <see cref="Habilitar"/>, que exigen a un Administrador (RN-09).
/// </summary>
public sealed class Usuario
{
    public const int LongitudNombres = 100;
    public const int LongitudApellidos = 100;
    public const int LongitudArea = 100;

    private Usuario()
    {
    }

    public Guid Id { get; private set; }
    public string Nombres { get; private set; } = string.Empty;
    public string Apellidos { get; private set; } = string.Empty;
    public string Correo { get; private set; } = string.Empty;
    public string Area { get; private set; } = string.Empty;
    public bool Habilitado { get; private set; }
    public RolUsuario Rol { get; private set; }
    public string ContrasenaHash { get; private set; } = string.Empty;

    public string NombreCompleto => $"{Nombres} {Apellidos}";

    public static Usuario Crear(
        string? nombres, string? apellidos, string? correo, string? area, RolUsuario rol, string contrasenaHash,
        bool habilitado = true)
    {
        var correoNormalizado = CorreoHelper.Normalizar(correo);
        if (correoNormalizado.Length == 0)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Rn08, MensajesValidacion.CorreoUsuarioVacio);
        }
        if (string.IsNullOrWhiteSpace(contrasenaHash))
        {
            throw new ArgumentException("El usuario necesita el hash de su contraseña.", nameof(contrasenaHash));
        }

        var usuario = new Usuario
        {
            Id = Guid.NewGuid(),
            Correo = correoNormalizado,
            Habilitado = habilitado,
            ContrasenaHash = contrasenaHash,
        };
        usuario.ActualizarDatos(nombres, apellidos, area, rol);
        return usuario;
    }

    public void ActualizarDatos(string? nombres, string? apellidos, string? area, RolUsuario rol)
    {
        Nombres = Texto.Requerido(nombres, LongitudNombres, MensajesValidacion.NombresVacios, MensajesValidacion.NombresDemasiadoLargos);
        Apellidos = Texto.Requerido(apellidos, LongitudApellidos, MensajesValidacion.ApellidosVacios, MensajesValidacion.ApellidosDemasiadoLargos);
        Area = Texto.Requerido(area, LongitudArea, MensajesValidacion.AreaVacia, MensajesValidacion.AreaDemasiadoLarga);
        Rol = rol;
    }

    /// <param name="esUltimoAdministradorHabilitado">El llamador lo calcula con la base: este usuario es el único Administrador habilitado.</param>
    public void Deshabilitar(Usuario actor, bool esUltimoAdministradorHabilitado)
    {
        ArgumentNullException.ThrowIfNull(actor);
        ExigirAdministrador(actor);
        if (actor.Id == Id)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Rn09, MensajesValidacion.NoPuedeDeshabilitarseASiMismo);
        }
        if (Rol == RolUsuario.Administrador && Habilitado && esUltimoAdministradorHabilitado)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Rn09, MensajesValidacion.UltimoAdministradorActivo);
        }
        Habilitado = false;
    }

    public void Habilitar(Usuario actor)
    {
        ArgumentNullException.ThrowIfNull(actor);
        ExigirAdministrador(actor);
        Habilitado = true;
    }

    private static void ExigirAdministrador(Usuario actor)
    {
        if (actor.Rol != RolUsuario.Administrador || !actor.Habilitado)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Rn09, MensajesValidacion.SoloAdministradorDeshabilita);
        }
    }
}
