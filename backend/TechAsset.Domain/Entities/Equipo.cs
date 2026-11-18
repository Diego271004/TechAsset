using TechAsset.Domain.Common;
using TechAsset.Domain.Enums;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Domain.Entities;

/// <summary>
/// Equipo tecnológico. Su estado solo cambia por los métodos de esta clase: <see cref="CambiarEstado"/> (Disponible,
/// Mantenimiento y Baja), y <see cref="MarcarPrestado"/> y <see cref="Liberar"/> (solo los usa un préstamo).
/// </summary>
public sealed class Equipo
{
    public const int LongitudNombre = 100;
    public const int LongitudMarca = 50;

    // Transiciones manuales válidas (modelo.md). «Prestado» no figura: se entra y se sale solo por un préstamo.
    private static readonly IReadOnlyDictionary<EstadoEquipo, EstadoEquipo[]> Transiciones =
        new Dictionary<EstadoEquipo, EstadoEquipo[]>
        {
            [EstadoEquipo.Disponible] = [EstadoEquipo.Mantenimiento, EstadoEquipo.Baja],
            [EstadoEquipo.Mantenimiento] = [EstadoEquipo.Disponible, EstadoEquipo.Baja],
        };

    private Equipo()
    {
    }

    public Guid Id { get; private set; }
    public string CodigoPatrimonial { get; private set; } = string.Empty;
    public string Nombre { get; private set; } = string.Empty;
    public string Categoria { get; private set; } = string.Empty;
    public string Marca { get; private set; } = string.Empty;
    public EstadoEquipo Estado { get; private set; }

    public static Equipo Registrar(string? codigoPatrimonial, string? nombre, string? categoria, string? marca)
    {
        var codigo = Common.CodigoPatrimonial.Normalizar(codigoPatrimonial);
        if (codigo.Length == 0)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Rn07, MensajesValidacion.CodigoPatrimonialVacio);
        }
        if (!Common.CodigoPatrimonial.EsValido(codigo))
        {
            throw new ReglaDeNegocioException(CodigosRegla.Rn07, MensajesValidacion.CodigoPatrimonialInvalido);
        }

        var equipo = new Equipo { Id = Guid.NewGuid(), CodigoPatrimonial = codigo, Estado = EstadoEquipo.Disponible };
        equipo.ActualizarDatos(nombre, categoria, marca);
        return equipo;
    }

    /// <summary>El código patrimonial no se modifica: es la identidad del equipo en el inventario.</summary>
    public void ActualizarDatos(string? nombre, string? categoria, string? marca)
    {
        Nombre = Texto.Requerido(nombre, LongitudNombre, MensajesValidacion.EquipoNombreVacio, MensajesValidacion.EquipoNombreDemasiadoLargo);
        Marca = Texto.Requerido(marca, LongitudMarca, MensajesValidacion.MarcaVacia, MensajesValidacion.MarcaDemasiadoLarga);
        if (!CategoriasEquipo.EsValida(categoria))
        {
            throw new ReglaDeNegocioException(CodigosRegla.Datos, MensajesValidacion.CategoriaInvalida);
        }
        Categoria = categoria!;
    }

    /// <param name="tienePrestamoActivo">El llamador lo consulta a la base: el equipo tiene un préstamo Activo.</param>
    public void CambiarEstado(EstadoEquipo nuevo, bool tienePrestamoActivo)
    {
        if (Estado == EstadoEquipo.Baja)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Transicion, MensajesValidacion.EquipoDadoDeBaja);
        }
        if (nuevo == EstadoEquipo.Prestado)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Transicion, MensajesValidacion.EstadoPrestadoSoloPorPrestamo);
        }
        if (Estado == EstadoEquipo.Prestado || tienePrestamoActivo)
        {
            throw new ReglaDeNegocioException(CodigosRegla.EquipoConPrestamoActivo, MensajesValidacion.EquipoConPrestamoActivo);
        }
        if (nuevo == Estado)
        {
            return;
        }
        if (!Transiciones.TryGetValue(Estado, out var permitidos) || !permitidos.Contains(nuevo))
        {
            throw new ReglaDeNegocioException(CodigosRegla.Transicion, MensajesValidacion.TransicionDeEstadoInvalida);
        }
        Estado = nuevo;
    }

    /// <summary>RN-01, RN-02 y RN-03: solo un equipo Disponible se presta.</summary>
    public void MarcarPrestado()
    {
        switch (Estado)
        {
            case EstadoEquipo.Disponible:
                Estado = EstadoEquipo.Prestado;
                break;
            case EstadoEquipo.Prestado:
                throw new ReglaDeNegocioException(CodigosRegla.Rn01, MensajesValidacion.EquipoYaPrestado);
            case EstadoEquipo.Mantenimiento:
                throw new ReglaDeNegocioException(CodigosRegla.Rn02, MensajesValidacion.EquipoEnMantenimiento);
            default:
                throw new ReglaDeNegocioException(CodigosRegla.Rn03, MensajesValidacion.EquipoDadoDeBaja);
        }
    }

    public void Liberar()
    {
        if (Estado != EstadoEquipo.Prestado)
        {
            throw new ReglaDeNegocioException(CodigosRegla.Transicion, MensajesValidacion.TransicionDeEstadoInvalida);
        }
        Estado = EstadoEquipo.Disponible;
    }
}
