using System.ComponentModel.DataAnnotations;
 
namespace TAUPortal.Dtos.Section
{
    public record SectionCreateDto(
        [Required, MaxLength(20)] string SectionCode,
        [Range(1, int.MaxValue)] int CourseID,
        [Range(1, int.MaxValue)] int SemesterID,
        [Range(1, 500)] int Capacity,
        [Required, MinLength(1)] List<SectionStaffAssignmentDto> Staff,
        List<SectionMeetingDto>? Meetings = null
    );
}