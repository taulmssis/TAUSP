namespace TAUPortal.Dtos.Student
{
    // One currently-active (EnrollmentStatus.Enrolled) section a student is
    // taking. Deliberately small - just enough for Student Management to
    // display and filter by - rather than reusing the full SectionDto, which
    // carries staff/meetings data this view has no use for.
    public record StudentEnrolledSectionDto(
        int SectionID,
        string CourseCode,
        string SectionCode
    );
}
