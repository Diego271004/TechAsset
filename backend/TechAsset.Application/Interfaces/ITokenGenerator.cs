using TechAsset.Domain.Entities;

namespace TechAsset.Application.Interfaces;

public interface ITokenGenerator
{
    (string token, DateTime expiraEn) Generar(Usuario usuario);
}
