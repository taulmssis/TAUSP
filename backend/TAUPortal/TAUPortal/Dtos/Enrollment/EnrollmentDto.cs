namespace TAUPortal.Dtos.Enrollment
{
    public record EnrollmentDto(
        int EnrollmentId,
        int StudentID,
        string StudentFirstName,
        string StudentLastName,
        int SectionID,
        string CourseName,
        string SectionCode,
        string Status,
        DateOnly EnrollDate,
        int AttemptNo,
        DateTime UpdatedAt
    );
}