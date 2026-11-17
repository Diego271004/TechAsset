using TechAsset.Application.Common;
using TechAsset.Domain.Common;
using TechAsset.Domain.Enums;

namespace TechAsset.Application.Tests.Common;

public class CorreoYTextosTests
{
    [Theory]
    [InlineData("  Ana.Torres@innovatech.com.pe ", "ana.torres@innovatech.com.pe")]
    [InlineData("", "")]
    [InlineData(null, "")]
    public void Normalizar_recorta_y_pasa_a_minusculas(string? entrada, string esperado) =>
        Assert.Equal(esperado, CorreoHelper.Normalizar(entrada));

    [Theory]
    [InlineData("0")]
    [InlineData("administrador")]
    [InlineData("")]
    [InlineData(null)]
    public void Los_roles_solo_se_aceptan_con_su_nombre_exacto(string? texto) =>
        Assert.False(TextosDominio.TryRol(texto, out _));
}
