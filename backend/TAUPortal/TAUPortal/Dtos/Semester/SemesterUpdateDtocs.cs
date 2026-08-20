using System.ComponentModel.DataAnnotations;

namespace TAUPortal.Dtos.Semester
{
    public record SemesterUpdateDto(
        [Required, MaxLength(50)] string Name,
        DateOnly StartDate,
        DateOnly EndDate,
        bool IsActive
    );
}