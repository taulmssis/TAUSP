// Services/CalendarService.cs
using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Calendar;
using TAUPortal.Interfaces;

namespace TAUPortal.Services
{
    public class CalendarService : ICalendarService
    {
        private readonly TAUPortalDbContext _db;

        public CalendarService(TAUPortalDbContext db)
        {
            _db = db;
        }

        public async Task<List<CalendarEventDto>> GetStudentCalendarAsync(int studentId)
        {
            var enrollments = await _db.Enrollments
                .AsNoTracking()
                .Where(e => e.StudentID == studentId)
                .Include(e => e.Section)
                    .ThenInclude(s => s.Course)
                .Include(e => e.Section)
                    .ThenInclude(s => s.Semester)
                .Include(e => e.Section)
                    .ThenInclude(s => s.Meetings)
                .Include(e => e.Section)
                    .ThenInclude(s => s.Assessments)
                        .ThenInclude(a => a.Assignment)
                .ToListAsync();

            var events = new List<CalendarEventDto>();

            foreach (var enrollment in enrollments)
            {
                var section = enrollment.Section;
                var courseCode = section.Course.CourseCode;

                // 1. Assessments (quizzes, midterms, finals, assignment-linked assessments)
                foreach (var assessment in section.Assessments)
                {
                    events.Add(new CalendarEventDto(
                        CalendarEventType.Assessment,
                        assessment.Title,
                        courseCode,
                        assessment.ScheduledStart,
                        assessment.ScheduledEnd
                    ));

                    // 2. Assignment deadlines (if this assessment has an attached Assignment)
                    if (assessment.Assignment is not null)
                    {
                        events.Add(new CalendarEventDto(
                            CalendarEventType.AssignmentDeadline,
                            $"{assessment.Title} Deadline",
                            courseCode,
                            assessment.Assignment.Deadline,
                            assessment.Assignment.Deadline
                        ));
                    }
                }

                // 3. Section meetings, expanded across the semester's date range
                var semester = section.Semester;
                foreach (var meeting in section.Meetings)
                {
                    for (var date = semester.StartDate; date <= semester.EndDate; date = date.AddDays(1))
                    {
                        if (date.DayOfWeek != meeting.DayOfWeek)
                            continue;

                        events.Add(new CalendarEventDto(
                            CalendarEventType.SectionMeeting,
                            $"{courseCode} Class",
                            courseCode,
                            date.ToDateTime(meeting.StartTime),
                            date.ToDateTime(meeting.EndTime)
                        ));
                    }
                }
            }

            return events.OrderBy(e => e.Start).ToList();
        }
    }
}