using TAUPortal.Dtos.Calendar;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface ICalendarService
    {
        Task<ServiceResult<List<CalendarEventDto>>> GetStudentCalendarAsync(
            int studentId,
            CallerContext caller,
            DateOnly? from = null,
            DateOnly? to = null,
            CancellationToken cancellationToken = default);
    }
}
