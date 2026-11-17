using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Domain.Enums;

namespace TechAsset.Application.Interfaces;

public interface IAuthService
{
    Task<ResultadoAutenticacion> IniciarSesionAsync(LoginRequestDto dto, CancellationToken cancellationToken);
}

public interface IUsuarioService
{
    Task<ResultadoOperacion<UsuarioDto>> CrearAsync(CrearUsuarioDto dto, CancellationToken cancellationToken);
    Task<IReadOnlyList<UsuarioDto>> ListarAsync(RolUsuario? rol, CancellationToken cancellationToken);
}
