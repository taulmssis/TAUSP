// Services/CalendarService.cs
using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Calendar;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;

namespace TAUPortal.Services
{
    public class CalendarService : ICalendarService
    {
        private readonly TAUPortalDbContext _db;

        public CalendarService(TAUPortalDbContext db)
        {
            _db = db;
        }

        public async Task<ServiceResult<List<CalendarEventDto>>> GetStudentCalendarAsync(int studentId)
        {
            var studentExists = await _db.Students.AnyAsync(s => s.ID == studentId);
            if (!studentExists)
            {
                return new ServiceResult<List<CalendarEventDto>>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Student not found."
                };
            }

            var enrollments = await _db.Enrollments
                .Where(e => e.StudentID == studentId && e.Status == EnrollmentStatus.Enrolled)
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

                foreach (var assessment in section.Assessments)
                {
                    if (assessment.Type == AssessmentType.Assignment && assessment.Assignment is not null)
                    {
                        events.Add(new CalendarEventDto(
                            CalendarEventType.AssignmentDeadline,
                            $"{assessment.Title} Deadline",
                            courseCode,
                            assessment.Assignment.Deadline,
                            assessment.Assignment.Deadline
                        ));
                    }
                    else
                    {
                        events.Add(new CalendarEventDto(
                            CalendarEventType.Assessment,
                            assessment.Title,
                            courseCode,
                            assessment.ScheduledStart,
                            assessment.ScheduledEnd
                        ));
                    }
                }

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

            return new ServiceResult<List<CalendarEventDto>>
            {
                Success = true,
                Data = events.OrderBy(e => e.Start).ToList()
            };
        }
    }
}