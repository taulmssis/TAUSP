namespace TAUPortal.Dtos.Enrollment
{

    public record WithdrawalRequestDto(
        int EnrollmentId,
        int StudentID,
        string StudentNumber,
        string StudentFirstName,
        string StudentLastName,
        string? StudentEmail,
        int SectionID,
        string SectionCode,
        int CourseID,
        string CourseCode,
        string CourseName,
        DateTime RequestedAt
    );

    public record WithdrawalOverviewDto(
        string? SemesterName,
        bool RegistrationOpen,
        List<WithdrawalRequestDto> Requests
    );
}