namespace TAUPortal.Dtos.Section
{
    public record SectionDto(
        int ID,
        string SectionCode,
        int CourseID,
        string CourseName,
        int SemesterID,
        string SemesterName,
        int Capacity,
        int EnrolledCount,
        List<SectionStaffDto> Staff,
        List<SectionMeetingDto> Meetings,
        DateTime? RegistrationOpenDate,
        DateTime? RegistrationCloseDate,
        int DepartmentID,
        string DepartmentName
    );
}
