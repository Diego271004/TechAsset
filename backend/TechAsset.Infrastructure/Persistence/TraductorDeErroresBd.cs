using Microsoft.EntityFrameworkCore;
using Npgsql;
using TechAsset.Domain.Common;
using TechAsset.Domain.Exceptions;

namespace TechAsset.Infrastructure.Persistence;

/// <summary>
/// Convierte lo que rechaza la base de datos (índice único de RN-01, triggers de RN-02, RN-03 y equipo con préstamo activo,
/// UNIQUE de RN-07 y RN-08, CHECK de RN-04 y RN-10, versión de fila) en la misma excepción de negocio que lanza el Domain.
/// Así una violación que solo la base detecta (por ejemplo, dos aprobaciones simultáneas) llega al usuario como un 409 claro.
/// </summary>
public static class TraductorDeErroresBd
{
    private static readonly IReadOnlyDictionary<string, (string Codigo, string Mensaje)> PorRestriccion =
        new Dictionary<string, (string, string)>
        {
            ["ux_prestamos_equipo_activo"] = (CodigosRegla.Rn01, MensajesValidacion.EquipoYaPrestado),
            ["uq_equipos_codigo"] = (CodigosRegla.Rn07, MensajesValidacion.CodigoPatrimonialYaRegistrado),
            ["uq_usuarios_correo"] = (CodigosRegla.Rn08, MensajesValidacion.CorreoYaRegistrado),
            ["ck_prestamos_rn04_devolucion_posterior"] = (CodigosRegla.Rn04, MensajesValidacion.FechaDevolucionNoPosterior),
            ["ck_prestamos_devolucion_real"] = (CodigosRegla.Rn04, MensajesValidacion.FechaDevolucionRealAnterior),
            ["ck_prestamos_rn10_observacion_al_devolver"] = (CodigosRegla.Rn10, MensajesValidacion.ObservacionesVacias),
        };

    private static readonly IReadOnlyDictionary<string, (string Codigo, string Mensaje)> PorCodigoSql =
        new Dictionary<string, (string, string)>
        {
            ["RN002"] = (CodigosRegla.Rn02, MensajesValidacion.EquipoEnMantenimiento),
            ["RN003"] = (CodigosRegla.Rn03, MensajesValidacion.EquipoDadoDeBaja),
            ["EQ001"] = (CodigosRegla.EquipoConPrestamoActivo, MensajesValidacion.EquipoConPrestamoActivo),
            ["EQ002"] = (CodigosRegla.EquipoConPrestamoActivo, MensajesValidacion.EquipoConPrestamoActivo),
        };

    /// <summary>La regla de negocio que explica el error de la base, o null si no es una regla conocida (se relanza tal cual).</summary>
    public static ReglaDeNegocioException? Traducir(Exception error)
    {
        if (error is DbUpdateConcurrencyException)
        {
            return new ReglaDeNegocioException(CodigosRegla.Concurrencia, MensajesValidacion.EquipoCambioConcurrente);
        }

        if (error.InnerException is not PostgresException pg)
        {
            return null;
        }
        if (PorCodigoSql.TryGetValue(pg.SqlState, out var porCodigo))
        {
            return new ReglaDeNegocioException(porCodigo.Codigo, porCodigo.Mensaje);
        }
        if (pg.ConstraintName is { } restriccion && PorRestriccion.TryGetValue(restriccion, out var porRestriccion))
        {
            return new ReglaDeNegocioException(porRestriccion.Codigo, porRestriccion.Mensaje);
        }
        return null;
    }
}
