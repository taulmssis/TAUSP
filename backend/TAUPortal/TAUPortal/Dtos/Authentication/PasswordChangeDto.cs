using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Dtos.Authentication
{
    public record PasswordChangeDto(
        [Required] string OldPassword,
        [Required] string NewPassword
        );
}
