namespace TAUPortal.Dtos.Section
{
    public record SectionDetailsDto(
        int ID,
        string SectionCode,
        string CourseCode,
        string CourseName,
        string SemesterName,
        int Capacity,
        int EnrolledStudentCount
    );
}