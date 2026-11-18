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

        ReglasDeUsuario.Aplicar(this, x => x.Nombres, x => x.Apellidos, x => x.Area, x => x.Rol);

        RuleFor(x => x.Correo)
            .ReglasDeCorreoInstitucional(dominio, MensajesValidacion.CorreoUsuarioVacio)
            .OverridePropertyName(CamposFormulario.Correo);

        RuleFor(x => x.Contrasena)
            .ReglasDeContrasenaInicial()
            .OverridePropertyName(CamposFormulario.Contrasena);
    }
}
