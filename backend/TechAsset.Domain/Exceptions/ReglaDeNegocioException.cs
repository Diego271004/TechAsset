namespace TechAsset.Domain.Exceptions;

/// <summary>Códigos de las reglas del caso (y de las propias del sistema) que viajan en <see cref="ReglaDeNegocioException"/>.</summary>
public static class CodigosRegla
{
    public const string Rn01 = "RN-01";
    public const string Rn02 = "RN-02";
    public const string Rn03 = "RN-03";
    public const string Rn04 = "RN-04";
    public const string Rn05 = "RN-05";
    public const string Rn06 = "RN-06";
    public const string Rn07 = "RN-07";
    public const string Rn08 = "RN-08";
    public const string Rn09 = "RN-09";
    public const string Rn10 = "RN-10";
    public const string Transicion = "EQ-TRANSICION";
    public const string EquipoConPrestamoActivo = "EQ-01";
    public const string EstadoDePrestamo = "PR-ESTADO";
    public const string Concurrencia = "CONCURRENCIA";
    public const string Datos = "DATOS";
}

/// <summary>Una regla del negocio no permite la operación. El mensaje es el que ve la persona; el código identifica la regla.</summary>
public sealed class ReglaDeNegocioException : Exception
{
    public ReglaDeNegocioException(string codigo, string mensaje) : base(mensaje)
    {
        Codigo = codigo;
    }

    public string Codigo { get; }
}
