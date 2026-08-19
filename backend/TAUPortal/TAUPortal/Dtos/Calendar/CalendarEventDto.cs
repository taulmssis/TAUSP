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
        DateTime End

    );
}
