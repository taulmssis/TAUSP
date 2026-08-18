using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Dtos.Faculty
{
    public record FacultyCreateDto(
        [Required]
        [StringLength(100, MinimumLength = 2)]

        string Name

        );
}
