using FluentValidation;
using Microsoft.Extensions.Options;
using TechAsset.Application.Common;
using TechAsset.Application.DTOs;
using TechAsset.Domain.Common;
using TechAsset.Domain.Entities;

namespace TechAsset.Application.Validators;

/// <summary>Reglas del registro de usuarios. Espera el correo normalizado y los textos sin espacios sobrantes.</summary>
public sealed class CrearUsuarioValidator : AbstractValidator<CrearUsuarioDto>
{
    public CrearUsuarioValidator(IOptions<OpcionesAutenticacion> opciones)
    {
        var dominio = ReglasCorreo.DominioNormalizado(opciones.Value);

        RuleFor(x => x.Nombres)
            .TextoObligatorio(Usuario.LongitudNombres, MensajesValidacion.NombresVacios, MensajesValidacion.NombresDemasiadoLargos)
            .OverridePropertyName(CamposFormulario.Nombres);

        RuleFor(x => x.Apellidos)
            .TextoObligatorio(Usuario.LongitudApellidos, MensajesValidacion.ApellidosVacios, MensajesValidacion.ApellidosDemasiadoLargos)
            .OverridePropertyName(CamposFormulario.Apellidos);

        RuleFor(x => x.Area)
            .TextoObligatorio(Usuario.LongitudArea, MensajesValidacion.AreaVacia, MensajesValidacion.AreaDemasiadoLarga)
            .OverridePropertyName(CamposFormulario.Area);

        RuleFor(x => x.Correo)
            .ReglasDeCorreoInstitucional(dominio, MensajesValidacion.CorreoUsuarioVacio)
            .OverridePropertyName(CamposFormulario.Correo);

        RuleFor(x => x.Rol)
            .ValorDeLista(rol => TextosDominio.TryRol(rol, out _), MensajesValidacion.RolVacio, MensajesValidacion.RolInvalido)
            .OverridePropertyName(CamposFormulario.Rol);

        RuleFor(x => x.Contrasena)
            .ReglasDeContrasenaInicial()
            .OverridePropertyName(CamposFormulario.Contrasena);
    }
}
