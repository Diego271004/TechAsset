namespace TechAsset.Application.DTOs;

public sealed record CrearUsuarioDto(
    string? Nombres,
    string? Apellidos,
    string? Correo,
    string? Area,
    string? Rol,
    bool? Habilitado,
    string? Contrasena);

/// <summary>El correo no se modifica (es la identidad de inicio de sesión).</summary>
public sealed record ActualizarUsuarioDto(string? Nombres, string? Apellidos, string? Area, string? Rol);

public sealed record CambiarEstadoUsuarioDto(bool? Habilitado);

public sealed record UsuarioDto(
    Guid Id, string Nombres, string Apellidos, string NombreCompleto, string Correo, string Area, string Rol, bool Habilitado);

public sealed record FiltroUsuarios(
    string? Texto, string? Rol, bool? Habilitado, string? Area, int Pagina, int TamanoPagina,
    string? Orden = null, string? Direccion = null);
