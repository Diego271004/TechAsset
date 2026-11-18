namespace TechAsset.Domain.Common;

/// <summary>Las 7 categorías del caso (S-14), iguales a la restricción ck_equipos_categoria de la base.</summary>
public static class CategoriasEquipo
{
    public static readonly IReadOnlyList<string> Todas =
    [
        "Laptops", "PCs de escritorio", "Monitores", "Impresoras", "Tablets", "Proyectores", "Equipos de red",
    ];

    public static bool EsValida(string? categoria) => categoria is not null && Todas.Contains(categoria);
}
