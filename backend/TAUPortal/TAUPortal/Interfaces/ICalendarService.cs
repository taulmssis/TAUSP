using TAUPortal.Dtos.Calendar;

namespace TAUPortal.Interfaces
{
    public interface ICalendarService
    {
        Task<ServiceResult<List<CalendarEventDto>>> GetStudentCalendarAsync(int id);
    }
}
