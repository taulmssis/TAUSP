using TAUPortal.Dtos.Calendar;

namespace TAUPortal.Interfaces
{
    public interface ICalendarService
    {
        Task<List<CalendarEventDto>> GetStudentCalendarAsync(int id);
    }
}
