using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Dtos.Course
{
    public record CourseUpdateDto(
        [Required, MaxLength(150)] string CourseName,
        [Required, MaxLength(20)] string CourseCode,
        [Range(0, 30)] decimal TAUCredits,
        [Range(0, 30)] decimal ECTSCredits
    );
}