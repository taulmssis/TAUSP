using TAUPortal.Dtos.Section;

namespace TAUPortal.Dtos.Instructor
{
    public record InstructorSectionDto(
        int SectionId,
        string CourseCode,
        string CourseName,
        string SectionCode,
        string SemesterName,
        int Capacity,
        int EnrolledStudentCount,
        List<SectionMeetingDto> Meetings
    );
}
