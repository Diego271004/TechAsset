namespace TechAsset.Application.Interfaces;

/// <summary>
/// Confirma en UNA transacción todos los cambios pendientes (por ejemplo: préstamo, equipo y movimiento al aprobar).
/// Si la base viola una regla (RN-01, RN-02, RN-07...), lanza ReglaDeNegocioException y no se guarda nada.
/// </summary>
public interface IUnidadDeTrabajo
{
    Task GuardarAsync(CancellationToken cancellationToken);
}
