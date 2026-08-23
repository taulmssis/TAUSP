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

        public async Task<ServiceResult<List<CalendarEventDto>>> GetStudentCalendarAsync(
            int studentId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var studentExists = await _db.Students.AnyAsync(s => s.ID == studentId, cancellationToken);
            if (!studentExists)
            {
                return Fail<List<CalendarEventDto>>(ErrorType.NotFound, "Student not found.");
            }

            // studentId comes straight from the route, so without this any signed-in user
            // could read anyone's timetable. Admins see all; teaching staff see only students
            // they actually teach; a student sees only themselves.
            var authorized = caller.IsAdmin
                || await AccessGuard.IsSelfAsync(_db, caller.PersonId, studentId, cancellationToken)
                || await AccessGuard.TeachesStudentAsync(_db, caller.PersonId, studentId, cancellationToken);

            if (!authorized)
            {
                return Fail<List<CalendarEventDto>>(
                    ErrorType.Forbidden,
                    "You are not allowed to view this student's calendar.");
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
                .ToListAsync(cancellationToken);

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

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };

    }
}