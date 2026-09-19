namespace TAUPortal.Dtos.Course
{
    public record CourseDetailsDto
    (
        int ID,
        string CourseName,
        string CourseCode,
        int DepartmentID,
        string DepartmentName,
        decimal TAUCredits,
        decimal ECTSCredits,
        List<CoursePrerequisiteDto>? Prerequisites = null,
        List<CoursePrerequisiteDto>? RequiredFor = null
     );
}
