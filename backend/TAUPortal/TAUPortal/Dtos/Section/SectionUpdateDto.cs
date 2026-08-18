using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Dtos.Section
{
    public record SectionUpdateDto
    (
        [Required, MaxLength(20)] string SectionCode,
        [Range(1, 500)] int Capacity
    );
}
