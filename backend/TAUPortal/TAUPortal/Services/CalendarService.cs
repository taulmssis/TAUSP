using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Calendar;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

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

            var sections = await _db.Enrollments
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
                .Select(e => e.Section)
                .ToListAsync(cancellationToken);

            var events = new List<CalendarEventDto>();
            foreach (var section in sections)
            {
                events.AddRange(BuildEventsForSection(section, from, to));
            }

            return new ServiceResult<List<CalendarEventDto>>
            {
                Success = true,
                Data = events.OrderBy(e => e.Start).ToList()
            };
        }

        public async Task<ServiceResult<List<CalendarEventDto>>> GetInstructorCalendarAsync(
            int personId,
            DateOnly? from = null,
            DateOnly? to = null,
            CancellationToken cancellationToken = default)
        {
            if (from is not null && to is not null && from > to)
            {
                return Fail<List<CalendarEventDto>>(ErrorType.Validation, "'from' must not be after 'to'.");
            }

            // No target-id authorization check needed here (unlike GetStudentCalendarAsync) -
            // personId always comes from the caller's own JWT, never a route parameter, so
            // this section-staff filter is inherently self-scoped. Same SectionRole.Instructor
            // filter as InstructorService.GetMySectionsAsync, so "Next Class"/"Today's Schedule"
            // always line up with exactly the sections shown on "My Courses".
            var sections = await _db.Sections
                .Where(s => s.Staff.Any(ss => ss.PersonID == personId && ss.Role == SectionRole.Instructor))
                .Include(s => s.Course)
                .Include(s => s.Semester)
                .Include(s => s.Meetings)
                .Include(s => s.Assessments)
                    .ThenInclude(a => a.Assignment)
                .ToListAsync(cancellationToken);

            var events = new List<CalendarEventDto>();
            foreach (var section in sections)
            {
                events.AddRange(BuildEventsForSection(section, from, to));
            }

            return new ServiceResult<List<CalendarEventDto>>
            {
                Success = true,
                Data = events.OrderBy(e => e.Start).ToList()
            };
        }

        // Shared by both calendar sources above - the only difference between a student's
        // and an instructor's calendar is which sections feed in (their enrollments vs. the
        // sections they're staffed on); once we have the section list, the event-building
        // logic (assessment/assignment deadlines + recurring weekly class meetings) is
        // identical, so it lives here once instead of being copy-pasted per role.
        private static IEnumerable<CalendarEventDto> BuildEventsForSection(
            Section section,
            DateOnly? from,
            DateOnly? to)
        {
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

                    yield return new CalendarEventDto(
                        CalendarEventType.AssignmentDeadline,
                        $"{assessment.Title} Deadline",
                        courseCode,
                        deadline,
                        deadline,
                        section.ID
                    );
                }
                else
                {
                    if (!IsWithinRange(DateOnly.FromDateTime(assessment.ScheduledStart), from, to))
                        continue;

                    yield return new CalendarEventDto(
                        CalendarEventType.Assessment,
                        assessment.Title,
                        courseCode,
                        assessment.ScheduledStart,
                        assessment.ScheduledEnd,
                        section.ID
                    );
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

                    yield return new CalendarEventDto(
                        CalendarEventType.SectionMeeting,
                        $"{courseCode} Class",
                        courseCode,
                        date.ToDateTime(meeting.StartTime),
                        date.ToDateTime(meeting.EndTime),
                        section.ID
                    );
                }
            }
        }

        private static bool IsWithinRange(DateOnly date, DateOnly? rangeStart, DateOnly? rangeEnd)
            => (rangeStart is null || date >= rangeStart) && (rangeEnd is null || date <= rangeEnd);

        private static DateOnly Max(DateOnly a, DateOnly b) => a > b ? a : b;

        private static DateOnly Min(DateOnly a, DateOnly b) => a < b ? a : b;

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };

    }
}
