namespace TAUPortal.Dtos.Enrollment
{
    // One pending drop request, as shown on the Department Head's "Drop Requests"
    // list - flat, unlike RegistrationCourseDto/RegistrationSectionDto, because
    // there's no capacity/Accept-All angle to a drop: each request is just
    // Accept (-> Withdrawn) or Decline (-> back to Enrolled).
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

    // Wraps the pending drop requests with the active semester's name, matching
    // RegistrationOverviewDto's shape for the registration side of the same page.
    public record WithdrawalOverviewDto(
        string? SemesterName,
        bool RegistrationOpen,
        List<WithdrawalRequestDto> Requests
    );
}
