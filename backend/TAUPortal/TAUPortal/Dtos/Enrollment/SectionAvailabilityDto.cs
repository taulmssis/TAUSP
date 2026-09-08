namespace TAUPortal.Dtos.Enrollment
{
    public record SectionAvailabilityDto(
        int SectionID,
        string CourseCode,
        string CourseName,
        string SectionCode,
        int Capacity,
        int EnrolledCount,
        bool IsEligible,
        string? IneligibilityReason,
        decimal Credits,
        string? Instructor,
        string? Schedule
    );
}