using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Dtos.CourseMaterial
{
    public record CourseMaterialCreateDto(
        [Required][StringLength(150, MinimumLength = 2)] string Title,
        [Required][Url] string MaterialUrl
    );
}
