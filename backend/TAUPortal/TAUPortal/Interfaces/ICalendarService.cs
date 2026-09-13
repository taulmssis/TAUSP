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

        // Self-scoped only (no target-id parameter, no separate authorization check
        // needed) - personId always comes from the caller's own JWT via GetCaller(),
        // so this can never be used to read someone else's calendar.
        Task<ServiceResult<List<CalendarEventDto>>> GetInstructorCalendarAsync(
            int personId,
            DateOnly? from = null,
            DateOnly? to = null,
            CancellationToken cancellationToken = default);
    }
}
