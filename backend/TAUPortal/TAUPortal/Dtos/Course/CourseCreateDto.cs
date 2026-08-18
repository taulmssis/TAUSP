using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Dtos.Course
{
    public record CourseCreateDto(
        [Required] string CourseName,
        [Required, StringLength(20)] string CourseCode,
        [Required] int DepartmentID,
        [Range(0, 30)] decimal TAUCredits,
        [Range(0, 30)] decimal ECTSCredits
    );
}