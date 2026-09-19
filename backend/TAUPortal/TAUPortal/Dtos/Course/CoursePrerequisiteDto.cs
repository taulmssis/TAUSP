namespace TAUPortal.Dtos.Course
{
    // One course referenced as a prerequisite relationship, either direction.
    public record CoursePrerequisiteDto(int CourseID, string CourseCode, string CourseName);
}
