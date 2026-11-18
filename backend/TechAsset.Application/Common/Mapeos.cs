using TechAsset.Application.DTOs;
using TechAsset.Domain.Entities;

namespace TechAsset.Application.Common;

/// <summary>Conversión de entidades a DTOs, en un solo lugar para que el formato de textos no se repita.</summary>
public static class Mapeos
{
    public static UsuarioDto ADto(this Usuario usuario) =>
        new(usuario.Id, usuario.Nombres, usuario.Apellidos, usuario.NombreCompleto, usuario.Correo, usuario.Area,
            usuario.Rol.ToString(), usuario.Habilitado);

    public static EquipoDto ADto(this Equipo equipo) =>
        new(equipo.Id, equipo.CodigoPatrimonial, equipo.Nombre, equipo.Categoria, equipo.Marca, equipo.Estado.ToString());
}
