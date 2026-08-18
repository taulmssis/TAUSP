using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Dtos.Section
{
    public class SectionUpdateDto
    {
        [Required, MaxLength(20)] string SectionCode,
        [Range(1, 500)] int Capacity
    }
}
