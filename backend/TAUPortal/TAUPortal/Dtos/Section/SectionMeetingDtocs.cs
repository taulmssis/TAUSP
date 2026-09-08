namespace TAUPortal.Dtos.Section
{
    public record SectionMeetingDto(
        DayOfWeek DayOfWeek,
        TimeOnly StartTime,
        TimeOnly EndTime
    );
}


