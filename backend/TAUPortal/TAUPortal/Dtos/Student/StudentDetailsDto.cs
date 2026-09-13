using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Student
{
    public record StudentDetailsDto(
        int Id,
        string StudentNumber,
        string FirstName,
        string LastName,
        string FatherName,
        string? UniversityEmail,
        string? PersonalEmail,
        string? Phone,
        DateOnly BirthDate,
        DateOnly AdmissionDate,
        string DepartmentName,
        decimal? CurrentCGPA,
        string? Nationality,
        string? Country,
        string? City,
        string? Address,
        Gender Gender,
        string? CurrentSemester,
        // Added so callers (e.g. the "already has a Student record" check when
        // creating an Instructor) can cross-reference this back to a Person
        // without a second round trip - mirrors the PersonID field already
        // added to InstructorDetailsDto for the same reason.
        int PersonID,
        // Added so Student Management can actually show what a student is
        // currently enrolled in - this DTO had no enrollment data at all
        // before, so the "Enrolled Sections" column always rendered empty
        // regardless of frontend changes.
        List<StudentEnrolledSectionDto> EnrolledSections
    );
}
