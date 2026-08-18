namespace TAUPortal.Dtos.Course
{
    public record CourseDto
    (
        int ID,
        string CourseName,
        string CourseCode,
        int DepartmentID,
        string DepartmentName,
        decimal TAUCredits,
        decimal ECTSCredits
     );
}
