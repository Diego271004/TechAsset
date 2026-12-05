using TechAsset.Infrastructure.Persistence;

namespace TechAsset.Infrastructure.Tests;

public class RelojLimaTests
{
    private sealed class TiempoFijo(DateTimeOffset utc) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => utc;
    }

    [Theory]
    [InlineData("2026-11-18T03:00:00Z", "2026-11-17")] // 22:00 en Lima: todavía es 17
    [InlineData("2026-11-18T04:59:59Z", "2026-11-17")] // 23:59:59 en Lima
    [InlineData("2026-11-18T05:00:00Z", "2026-11-18")] // medianoche en Lima
    [InlineData("2026-11-17T15:00:00Z", "2026-11-17")]
    public void Hoy_es_la_fecha_de_Lima_UTC_menos_5(string utc, string esperado)
    {
        var reloj = new RelojLima(new TiempoFijo(DateTimeOffset.Parse(utc)));

        Assert.Equal(DateOnly.Parse(esperado), reloj.Hoy);
    }

    [Fact]
    public void El_dia_de_Lima_empieza_a_las_5_UTC_y_se_entrega_en_UTC()
    {
        var inicio = RelojLima.InicioDelDia(new DateOnly(2026, 11, 18));

        Assert.Equal(DateTimeOffset.Parse("2026-11-18T05:00:00Z"), inicio);
        Assert.Equal(TimeSpan.Zero, inicio.Offset);
    }

    [Fact]
    public void El_inicio_del_ultimo_dia_posible_no_desborda()
    {
        Assert.Equal(DateTimeOffset.Parse("9999-12-31T05:00:00Z"), RelojLima.InicioDelDia(DateOnly.MaxValue));
    }

    [Fact]
    public void Ahora_es_un_instante_en_UTC()
    {
        var instante = DateTimeOffset.Parse("2026-11-17T15:00:00Z");

        Assert.Equal(TimeSpan.Zero, new RelojLima(new TiempoFijo(instante)).Ahora.Offset);
    }
}
