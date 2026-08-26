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
            DateOnly? from = null,
            DateOnly? to = null,
            CancellationToken cancellationToken = default)
        {
            if (from is not null && to is not null && from > to)
            {
                return Fail<List<CalendarEventDto>>(ErrorType.Validation, "'from' must not be after 'to'.");
            }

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
                var semester = section.Semester;

                // Assessment/assignment deadlines are absolute dates that aren't guaranteed to
                // fall inside the section's semester window (e.g. an extended deadline) - filter
                // those against the caller's requested range only, unbounded on whichever side
                // wasn't supplied.
                foreach (var assessment in section.Assessments)
                {
                    if (assessment.Type == AssessmentType.Assignment && assessment.Assignment is not null)
                    {
                        var deadline = assessment.Assignment.Deadline;
                        if (!IsWithinRange(DateOnly.FromDateTime(deadline), from, to))
                            continue;

                        events.Add(new CalendarEventDto(
                            CalendarEventType.AssignmentDeadline,
                            $"{assessment.Title} Deadline",
                            courseCode,
                            deadline,
                            deadline
                        ));
                    }
                    else
                    {
                        if (!IsWithinRange(DateOnly.FromDateTime(assessment.ScheduledStart), from, to))
                            continue;

                        events.Add(new CalendarEventDto(
                            CalendarEventType.Assessment,
                            assessment.Title,
                            courseCode,
                            assessment.ScheduledStart,
                            assessment.ScheduledEnd
                        ));
                    }
                }

                // Class meetings recur weekly for the whole semester, so unlike the deadlines
                // above they DO need a bounded loop - clamp to the section's own semester dates
                // purely so a narrow request (e.g. "this week") doesn't walk the entire semester.
                var meetingRangeStart = from is null ? semester.StartDate : Max(from.Value, semester.StartDate);
                var meetingRangeEnd = to is null ? semester.EndDate : Min(to.Value, semester.EndDate);

                foreach (var meeting in section.Meetings)
                {
                    for (var date = meetingRangeStart; date <= meetingRangeEnd; date = date.AddDays(1))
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

        private static bool IsWithinRange(DateOnly date, DateOnly? rangeStart, DateOnly? rangeEnd)
            => (rangeStart is null || date >= rangeStart) && (rangeEnd is null || date <= rangeEnd);

        private static DateOnly Max(DateOnly a, DateOnly b) => a > b ? a : b;

        private static DateOnly Min(DateOnly a, DateOnly b) => a < b ? a : b;

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };

    }
}