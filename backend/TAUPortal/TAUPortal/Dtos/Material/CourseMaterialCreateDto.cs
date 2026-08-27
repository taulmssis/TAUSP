using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Dtos.Material
{
    public record CourseMaterialCreateDto(
        [Required, MaxLength(200)] string Title,
        [Required, Url, MaxLength(2000)] string MaterialUrl
    );
}
