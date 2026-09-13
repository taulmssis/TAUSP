using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Section;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Tables;
using TAUPortal.Models.Enums;

namespace TAUPortal.Services
{
    public class SectionService : ISectionService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public SectionService(
            TAUPortalDbContext context,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
        }
        private static SectionDto ToDto(Section s) => new(
            s.ID,
            s.SectionCode,
            s.CourseID,
            s.Course.CourseName,
            s.SemesterID,
            s.Semester.Name,
            s.Capacity,
            s.Enrollments.Count(e => e.Status == EnrollmentStatus.Enrolled),
            s.Staff.Select(st => new SectionStaffDto(
                st.PersonID,
                st.Person.FirstName,
                st.Person.LastName,
                st.Role.ToString()
            )).ToList(),
            s.Meetings
                .OrderBy(m => m.DayOfWeek)
                .ThenBy(m => m.StartTime)
                .Select(m => new SectionMeetingDto(m.DayOfWeek, m.StartTime, m.EndTime))
                .ToList(),
            s.RegistrationOpenDate,
            s.RegistrationCloseDate,
            s.Course.DepartmentID,
            s.Course.Department.DepartmentName);

        private IQueryable<Section> BaseQuery() =>
            _context.Sections
                .Include(s => s.Course).ThenInclude(c => c.Department)
                .Include(s => s.Semester)
                .Include(s => s.Enrollments)
                .Include(s => s.Staff).ThenInclude(st => st.Person)
                .Include(s => s.Meetings);

        private static string? ValidateMeetings(IReadOnlyList<SectionMeetingDto> meetings)
        {
            foreach (var m in meetings)
            {
                if (m.EndTime <= m.StartTime)
                    return $"Meeting end time must be after start time ({m.DayOfWeek} {m.StartTime:HH\\:mm}-{m.EndTime:HH\\:mm}).";
            }

            for (int i = 0; i < meetings.Count; i++)
            {
                var a = meetings[i];
                for (int j = i + 1; j < meetings.Count; j++)
                {
                    var b = meetings[j];
                    if (a.DayOfWeek == b.DayOfWeek && a.StartTime < b.EndTime && b.StartTime < a.EndTime)
                        return $"This section lists two overlapping meeting times on {a.DayOfWeek}.";
                }
            }

            return null;
        }

        public async Task<List<SectionDto>> GetSectionsAsync(CancellationToken cancellationToken = default)
            => await BaseQuery().Select(s => ToDto(s)).ToListAsync(cancellationToken);

        public async Task<List<SectionDto>> GetSectionsByCourseAsync(int courseId, CancellationToken cancellationToken = default)
            => await BaseQuery().Where(s => s.CourseID == courseId).Select(s => ToDto(s)).ToListAsync(cancellationToken);

        public async Task<ServiceResult<SectionDto>> GetSectionByIdAsync(int sectionId, CancellationToken cancellationToken = default)
        {
            var section = await BaseQuery().FirstOrDefaultAsync(s => s.ID == sectionId, cancellationToken);
            if (section == null)
                return Fail(ErrorType.NotFound, "Section not found.");

            return new ServiceResult<SectionDto> { Success = true, Data = ToDto(section) };
        }

        public async Task<ServiceResult<SectionDto>> CreateSectionAsync(SectionCreateDto request, CancellationToken cancellationToken = default)
        {
            var course = await _context.Courses.FindAsync(new object?[] { request.CourseID }, cancellationToken);
            var semester = await _context.Semesters.FindAsync(new object?[] { request.SemesterID }, cancellationToken);
            if (course == null || semester == null)
                return Fail(ErrorType.NotFound, "Course or Semester not found.");

            bool duplicate = await _context.Sections.AnyAsync(s =>
                s.CourseID == request.CourseID &&
                s.SemesterID == request.SemesterID &&
                s.SectionCode == request.SectionCode, cancellationToken);
            if (duplicate)
                return Fail(ErrorType.Conflict, "This section code already exists for this course and semester.");

            if (!request.Staff.Any(s => s.Role == nameof(SectionRole.Instructor)))
                return Fail(ErrorType.Validation, "A section must have at least one Instructor.");

            foreach (var s in request.Staff)
            {
                if (!Enum.TryParse<SectionRole>(s.Role, out _))
                    return Fail(ErrorType.Validation, $"Invalid role: {s.Role}");
            }

            var personIds = request.Staff.Select(s => s.PersonID).ToList();
            var existingPeople = await _context.People
                .Where(p => personIds.Contains(p.ID))
                .Select(p => p.ID)
                .ToListAsync(cancellationToken);

            var missing = personIds.Except(existingPeople).ToList();
            if (missing.Count > 0)
                return Fail(ErrorType.NotFound, $"Person(s) not found: {string.Join(", ", missing)}");

            // A person can only be staffed as Instructor if they actually have an Instructor
            // record - otherwise the data model ends up claiming a Student teaches a section.
            var instructorPersonIds = request.Staff
                .Where(s => s.Role == nameof(SectionRole.Instructor))
                .Select(s => s.PersonID)
                .ToList();

            if (instructorPersonIds.Count > 0)
            {
                var actualInstructorIds = await _context.Instructors
                    .Where(i => instructorPersonIds.Contains(i.PersonID))
                    .Select(i => i.PersonID)
                    .ToListAsync(cancellationToken);

                var notInstructors = instructorPersonIds.Except(actualInstructorIds).ToList();
                if (notInstructors.Count > 0)
                    return Fail(ErrorType.Validation, $"Person(s) assigned as Instructor are not registered instructors: {string.Join(", ", notInstructors)}");
            }

            var meetings = request.Meetings ?? new List<SectionMeetingDto>();
            var meetingError = ValidateMeetings(meetings);
            if (meetingError != null)
                return Fail(ErrorType.Validation, meetingError);

            var section = new Section
            {
                SectionCode = request.SectionCode,
                CourseID = request.CourseID,
                SemesterID = request.SemesterID,
                Capacity = request.Capacity,
                Staff = request.Staff.Select(s => new SectionStaff
                {
                    PersonID = s.PersonID,
                    Role = Enum.Parse<SectionRole>(s.Role)
                }).ToList(),

                Meetings = meetings.Select(m => new SectionMeeting
                {
                    DayOfWeek = m.DayOfWeek,
                    StartTime = m.StartTime,
                    EndTime = m.EndTime
                }).ToList()
            };

            _context.Sections.Add(section);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not create section due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.SectionCreated,
                _httpContextAccessor.GetUserId(),
                $"Created SectionID {section.ID} ({section.SectionCode}) for CourseID {section.CourseID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return await GetSectionByIdAsync(section.ID, cancellationToken);
        }

        public async Task<ServiceResult<SectionDto>> UpdateSectionAsync(int sectionId, SectionUpdateDto request, CancellationToken cancellationToken = default)
        {
            var section = await BaseQuery().FirstOrDefaultAsync(s => s.ID == sectionId, cancellationToken);
            if (section == null)
                return Fail(ErrorType.NotFound, "Section not found.");

            bool duplicate = await _context.Sections.AnyAsync(s =>
                s.ID != sectionId &&
                s.CourseID == section.CourseID &&
                s.SemesterID == section.SemesterID &&
                s.SectionCode == request.SectionCode, cancellationToken);
            if (duplicate)
                return Fail(ErrorType.Conflict, "This section code already exists for this course and semester.");

            var meetingError = ValidateMeetings(request.Meetings);
            if (meetingError != null)
                return Fail(ErrorType.Validation, meetingError);

            section.SectionCode = request.SectionCode;
            section.Capacity = request.Capacity;

            // 
            _context.SectionMeetings.RemoveRange(section.Meetings);
            foreach (var m in request.Meetings)
            {
                _context.SectionMeetings.Add(new SectionMeeting
                {
                    SectionID = sectionId,
                    DayOfWeek = m.DayOfWeek,
                    StartTime = m.StartTime,
                    EndTime = m.EndTime
                });
            }

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail(ErrorType.Conflict, "This section was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not update section due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.SectionUpdated,
                _httpContextAccessor.GetUserId(),
                $"Updated SectionID {section.ID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            var updated = await BaseQuery().FirstAsync(s => s.ID == sectionId, cancellationToken);
            return new ServiceResult<SectionDto> { Success = true, Data = ToDto(updated) };
        }

        public async Task<ServiceResult<SectionDto>> AddStaffAsync(int sectionId, SectionAddStaffDto request, CallerContext caller, CancellationToken cancellationToken = default)
        {
            var section = await BaseQuery().FirstOrDefaultAsync(s => s.ID == sectionId, cancellationToken);
            if (section == null)
                return Fail(ErrorType.NotFound, "Section not found.");


            var authorized = caller.IsAdmin ||
                await AccessGuard.IsDepartmentHeadAsync(_context, caller.PersonId, section.Course.DepartmentID, cancellationToken);
            if (!authorized)
                return Fail(ErrorType.Forbidden, "You do not manage the department this section belongs to.");

            var person = await _context.People.FindAsync(new object?[] { request.PersonID }, cancellationToken);
            if (person == null)
                return Fail(ErrorType.NotFound, "Person not found.");

            bool alreadyAssigned = section.Staff.Any(s => s.PersonID == request.PersonID);
            if (alreadyAssigned)
                return Fail(ErrorType.Conflict, "This person is already assigned to this section.");

            if (!Enum.TryParse<SectionRole>(request.Role, out var role))
                return Fail(ErrorType.Validation, "Invalid role.");

            if (role == SectionRole.Instructor)
            {
                bool isInstructor = await _context.Instructors.AnyAsync(i => i.PersonID == request.PersonID, cancellationToken);
                if (!isInstructor)
                    return Fail(ErrorType.Validation, "This person is not a registered instructor.");
            }

            _context.SectionStaff.Add(new SectionStaff
            {
                SectionID = sectionId,
                PersonID = request.PersonID,
                Role = role
            });

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "This person is already assigned to this section.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.SectionStaffAdded,
                _httpContextAccessor.GetUserId(),
                $"Added PersonID {request.PersonID} to SectionID {sectionId} as {request.Role}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            var updated = await BaseQuery().FirstAsync(s => s.ID == sectionId, cancellationToken);
            return new ServiceResult<SectionDto> { Success = true, Data = ToDto(updated) };
        }

        public async Task<ServiceResult<SectionDto>> RemoveStaffAsync(int sectionId, int personId, CallerContext caller, CancellationToken cancellationToken = default)
        {
            var section = await BaseQuery().FirstOrDefaultAsync(s => s.ID == sectionId, cancellationToken);
            if (section == null)
                return Fail(ErrorType.NotFound, "Section not found.");

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsDepartmentHeadAsync(_context, caller.PersonId, section.Course.DepartmentID, cancellationToken);
            if (!authorized)
                return Fail(ErrorType.Forbidden, "You do not manage the department this section belongs to.");

            var staffEntry = section.Staff.FirstOrDefault(s => s.PersonID == personId);
            if (staffEntry == null)
                return Fail(ErrorType.NotFound, "This person is not assigned to this section.");

            bool isOnlyInstructor = staffEntry.Role == SectionRole.Instructor &&
                section.Staff.Count(s => s.Role == SectionRole.Instructor) == 1;
            if (isOnlyInstructor)
                return Fail(ErrorType.Validation, "Cannot remove the only instructor from a section.");

            _context.SectionStaff.Remove(staffEntry);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not remove this staff member due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.SectionStaffRemoved,
                _httpContextAccessor.GetUserId(),
                $"Removed PersonID {personId} from SectionID {sectionId}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            var updated = await BaseQuery().FirstAsync(s => s.ID == sectionId, cancellationToken);
            return new ServiceResult<SectionDto> { Success = true, Data = ToDto(updated) };
        }

        public async Task<ServiceResult<SectionDto>> DeleteSectionAsync(int sectionId, CancellationToken cancellationToken = default)
        {
            var section = await BaseQuery().FirstOrDefaultAsync(s => s.ID == sectionId, cancellationToken);
            if (section == null)
                return Fail(ErrorType.NotFound, "Section not found.");

            var dto = ToDto(section);
            _context.Sections.Remove(section);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Cannot delete this section because related records still reference it.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.SectionDeleted,
                _httpContextAccessor.GetUserId(),
                $"Deleted SectionID {sectionId} ({dto.SectionCode}).",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<SectionDto> { Success = true, Data = dto };
        }

        public async Task<ServiceResult<SectionDto>> SetRegistrationWindowAsync(
            int sectionId,
            SectionRegistrationWindowDto request,
            CancellationToken cancellationToken = default)
        {
            var section = await BaseQuery().FirstOrDefaultAsync(s => s.ID == sectionId, cancellationToken);
            if (section == null)
                return Fail(ErrorType.NotFound, "Section not found.");

            if (request.RegistrationOpenDate.HasValue && request.RegistrationCloseDate.HasValue &&
                request.RegistrationCloseDate.Value <= request.RegistrationOpenDate.Value)
            {
                return Fail(ErrorType.Validation, "Registration close date must be after the open date.");
            }

            section.RegistrationOpenDate = request.RegistrationOpenDate;
            section.RegistrationCloseDate = request.RegistrationCloseDate;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail(ErrorType.Conflict, "This section was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not update the registration window due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.SectionRegistrationWindowUpdated,
                _httpContextAccessor.GetUserId(),
                $"Updated registration window for SectionID {section.ID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<SectionDto> { Success = true, Data = ToDto(section) };
        }

        private static ServiceResult<SectionDto> Fail(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}