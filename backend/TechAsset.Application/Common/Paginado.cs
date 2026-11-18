namespace TechAsset.Application.Common;

/// <summary>Una página de resultados con el total, para listados con paginación en el servidor.</summary>
public sealed record Paginado<T>(IReadOnlyList<T> Elementos, int Total, int Pagina, int TamanoPagina)
{
    public int TotalPaginas => TamanoPagina <= 0 ? 0 : (int)Math.Ceiling(Total / (double)TamanoPagina);
}

/// <summary>Parámetros de paginación ya corregidos: página mínima 1 y tamaño entre 1 y 100.</summary>
public readonly record struct Pagina(int Numero, int Tamano)
{
    public const int TamanoPorDefecto = 10;
    public const int TamanoMaximo = 100;

    public static Pagina De(int? numero, int? tamano) =>
        new(Math.Max(numero ?? 1, 1), Math.Clamp(tamano ?? TamanoPorDefecto, 1, TamanoMaximo));

    public int Omitir => (Numero - 1) * Tamano;
}
