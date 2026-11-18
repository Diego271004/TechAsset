namespace TechAsset.Application.Common;

/// <summary>Nombres de campo en las respuestas 400 y 409 (camelCase, igual que el JSON y que los formularios del frontend).</summary>
public static class CamposFormulario
{
    public const string Correo = "correo";
    public const string Contrasena = "contrasena";
    public const string Nombres = "nombres";
    public const string Apellidos = "apellidos";
    public const string Area = "area";
    public const string Rol = "rol";
    public const string Habilitado = "habilitado";

    public const string CodigoPatrimonial = "codigoPatrimonial";
    public const string Nombre = "nombre";
    public const string Categoria = "categoria";
    public const string Marca = "marca";
    public const string Estado = "estado";

    public const string UsuarioId = "usuarioId";
    public const string EquipoId = "equipoId";
    public const string FechaPrestamo = "fechaPrestamo";
    public const string FechaDevolucion = "fechaDevolucion";
    public const string FechaDevolucionReal = "fechaDevolucionReal";
    public const string Observaciones = "observaciones";
    public const string Motivo = "motivo";

    public const string Orden = "orden";
    public const string Direccion = "direccion";
    public const string Desde = "desde";
    public const string Hasta = "hasta";
}
