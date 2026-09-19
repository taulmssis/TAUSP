namespace TAUPortal.Dtos.Calendar
{
    public enum CalendarEventType
    {
        AssignmentDeadline,
        Assessment,
        SectionMeeting
    }

    public record CalendarEventDto(

        CalendarEventType Type,
        string Title,
        string CourseCode,
        DateTime Start,
        DateTime End,

        // The section the event belongs to, so the UI can open the exact section
        // (a course code alone is ambiguous when a person has several sections of it).
        int? SectionID = null

    );
}
