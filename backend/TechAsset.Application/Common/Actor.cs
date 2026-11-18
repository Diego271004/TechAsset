using TechAsset.Domain.Enums;

namespace TechAsset.Application.Common;

/// <summary>Quien realiza la operación, tomado del token de sesión por la API.</summary>
public sealed record Actor(Guid Id, RolUsuario Rol);
