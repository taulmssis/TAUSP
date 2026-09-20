namespace TAUPortal.Dtos.Enrollment
{
    public record RegistrationStudentDto(
        int EnrollmentId,
        int StudentID,
        string StudentNumber,
        string StudentFirstName,
        string StudentLastName,
        string? StudentEmail,
        decimal? StudentCGPA,
        string Status,
        DateOnly EnrollDate
    );
    public record RegistrationSectionDto(
        int SectionID,
        string SectionCode,
        int Capacity,
        int AcceptedCount,
        List<RegistrationStudentDto> PendingStudents,
        List<RegistrationStudentDto> AcceptedStudents
    );

    // A course header ("CENG213 sections:") with its section cards underneath.
    public record RegistrationCourseDto(
        int CourseID,
        string CourseCode,
        string CourseName,
        List<RegistrationSectionDto> Sections
    );

    public record AcceptAllResultDto(
        int AcceptedCount,
        int StillPendingCount
    );

    // Wraps the course/section listing with the active semester's registration
    // window, so the Registration Approval page can show "Registration has
    // finished for <semester>" once the window closes, instead of (or above)
    // an empty course list.
    public record RegistrationOverviewDto(
        string? SemesterName,
        bool RegistrationOpen,
        DateTime? RegistrationOpenDate,
        DateTime? RegistrationCloseDate,
        List<RegistrationCourseDto> Courses
    );

    public record DroppedStudentDto(
        int EnrollmentId,
        int StudentID,
        string StudentNumber,
        string FirstName,
        string LastName,
        string? Email,
        string Status,
        DateOnly EnrollDate,
        DateTime UpdatedAt
    );
}
