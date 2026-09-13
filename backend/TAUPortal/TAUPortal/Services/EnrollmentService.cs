using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Enrollment;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class EnrollmentService : IEnrollmentService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public EnrollmentService(
            TAUPortalDbContext context,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
        }

        private static readonly Expression<Func<Enrollment, EnrollmentDto>> ProjectToDto =
            e => new EnrollmentDto(
                e.ID,
                e.StudentID,
                e.Student.Person.FirstName,
                e.Student.Person.LastName,
                e.SectionID,
                e.Section.Course.CourseName,
                e.Section.SectionCode,
                e.Status.ToString(),
                e.EnrollDate,
                e.AttemptNo,
                e.UpdatedAt,
                e.Section.Course.CourseCode,
                e.Section.Course.TAUCredits
            );

        private static readonly Func<Enrollment, EnrollmentDto> ToDto = ProjectToDto.Compile();

        private static string? FormatSchedule(IEnumerable<SectionMeeting> meetings)
        {
            var text = string.Join(
                ", ",
                meetings
                    .OrderBy(m => m.DayOfWeek)
                    .ThenBy(m => m.StartTime)
                    .Select(m => $"{m.DayOfWeek.ToString()[..3]} {m.StartTime:HH:mm}-{m.EndTime:HH:mm}"));

            return text.Length == 0 ? null : text;
        }

        private static string? FormatInstructor(IEnumerable<SectionStaff> staff)
        {
            var instructor = staff.FirstOrDefault(st => st.Role == SectionRole.Instructor);
            return instructor == null ? null : $"{instructor.Person.FirstName} {instructor.Person.LastName}";
        }

        private static string? FindScheduleConflict(
            IEnumerable<SectionMeeting> candidateMeetings,
            IEnumerable<Section> enrolledSections)
        {
            var candidates = candidateMeetings.ToList();

            foreach (var enrolledSection in enrolledSections)
            {
                foreach (var existing in enrolledSection.Meetings)
                {
                    foreach (var candidate in candidates)
                    {
                        if (candidate.DayOfWeek != existing.DayOfWeek)
                            continue;

                        bool overlaps = candidate.StartTime < existing.EndTime && existing.StartTime < candidate.EndTime;
                        if (overlaps)
                            return enrolledSection.Course.CourseCode;
                    }
                }
            }

            return null;
        }

        private static (DateTime? Open, DateTime? Close) ResolveRegistrationWindow(Section section)
        {
            var open = section.RegistrationOpenDate ?? section.Semester.RegistrationOpenDate;
            var close = section.RegistrationCloseDate ?? section.Semester.RegistrationCloseDate;
            return (open, close);
        }

        private static string? CheckRegistrationWindow(Section section, DateTime now)
        {
            var (open, close) = ResolveRegistrationWindow(section);

            if (open.HasValue && now < open.Value)
                return $"Registration for this section opens {open.Value:MMM d, yyyy HH:mm} UTC.";

            if (close.HasValue && now > close.Value)
                return $"Registration for this section closed on {close.Value:MMM d, yyyy HH:mm} UTC.";

            return null;
        }

        public async Task<ServiceResult<List<EnrollmentDto>>> GetEnrollmentsAsync(
            int page,
            int pageSize,
            CancellationToken cancellationToken = default)
        {
            if (page < 1)
                page = 1;

            if (pageSize < 1)
                pageSize = 20;

            var enrollments = await _context.Enrollments
                .AsNoTracking()
                .OrderBy(e => e.ID)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(ProjectToDto)
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<EnrollmentDto>>
            {
                Success = true,
                Data = enrollments
            };
        }

        public async Task<ServiceResult<List<EnrollmentDto>>> GetEnrollmentsBySectionAsync(
            int sectionId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            bool authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, sectionId, cancellationToken);

            if (!authorized)
                return Fail<List<EnrollmentDto>>(ErrorType.Forbidden, "You are not assigned to this section.");

            var enrollments = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.SectionID == sectionId)
                .OrderBy(e => e.ID)
                .Select(ProjectToDto)
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<EnrollmentDto>>
            {
                Success = true,
                Data = enrollments
            };
        }

        public async Task<ServiceResult<List<EnrollmentDto>>> GetEnrollmentsByStudentAsync(
            int studentId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            bool authorized = caller.IsAdmin ||
                await AccessGuard.IsSelfAsync(_context, caller.PersonId, studentId, cancellationToken) ||
                await AccessGuard.TeachesStudentAsync(_context, caller.PersonId, studentId, cancellationToken);

            if (!authorized)
                return Fail<List<EnrollmentDto>>(ErrorType.Forbidden, "You are not permitted to view this student's enrollments.");

            var enrollments = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.StudentID == studentId && e.Status == EnrollmentStatus.Enrolled)
                .OrderBy(e => e.ID)
                .Select(ProjectToDto)
                .ToListAsync(cancellationToken);
            if (enrollments.Count > 0)
            {
                var sectionIds = enrollments.Select(e => e.SectionID).Distinct().ToList();

                var sections = await _context.Sections
                    .AsNoTracking()
                    .Where(s => sectionIds.Contains(s.ID))
                    .Include(s => s.Meetings)
                    .Include(s => s.Staff).ThenInclude(st => st.Person)
                    .ToListAsync(cancellationToken);

                var byId = sections.ToDictionary(s => s.ID);

                enrollments = enrollments
                    .Select(e => byId.TryGetValue(e.SectionID, out var section)
                        ? e with
                        {
                            Schedule = FormatSchedule(section.Meetings),
                            Instructor = FormatInstructor(section.Staff)
                        }
                        : e)
                    .ToList();
            }

            return new ServiceResult<List<EnrollmentDto>>
            {
                Success = true,
                Data = enrollments
            };
        }

        public async Task<ServiceResult<EnrollmentDto>> GetEnrollmentByIdAsync(
            int id,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var sectionId = await AccessGuard.GetEnrollmentSectionIdAsync(_context, id, cancellationToken);

            if (sectionId == null)
                return Fail<EnrollmentDto>(ErrorType.NotFound, "Enrollment not found.");

            bool authorized = caller.IsAdmin ||
                await AccessGuard.OwnsEnrollmentAsync(_context, caller.PersonId, id, cancellationToken) ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, sectionId.Value, cancellationToken);

            if (!authorized)
                return Fail<EnrollmentDto>(ErrorType.Forbidden, "You are not permitted to view this enrollment.");

            var enrollment = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.ID == id)
                .Select(ProjectToDto)
                .FirstOrDefaultAsync(cancellationToken);

            if (enrollment == null)
                return Fail<EnrollmentDto>(ErrorType.NotFound, "Enrollment not found.");

            return new ServiceResult<EnrollmentDto>
            {
                Success = true,
                Data = enrollment
            };
        }

        public async Task<ServiceResult<List<SectionAvailabilityDto>>> GetAvailableSectionsForSelfAsync(
    CallerContext caller,
    int semesterId,
    CancellationToken cancellationToken = default)
        {
            var student = await _context.Students
                .FirstOrDefaultAsync(s => s.PersonID == caller.PersonId, cancellationToken);

            if (student == null)
                return Fail<List<SectionAvailabilityDto>>(ErrorType.Forbidden, "No student record is associated with this account.");

            var sections = await _context.Sections
                .Where(s => s.SemesterID == semesterId)
                .Include(s => s.Course).ThenInclude(c => c.Prerequisites)
                .Include(s => s.Course).ThenInclude(c => c.Department).ThenInclude(d => d.University)
                .Include(s => s.Enrollments)
                .Include(s => s.Meetings)
                .Include(s => s.Staff).ThenInclude(st => st.Person)
                .Include(s => s.Semester)
                .ToListAsync(cancellationToken);

            if (sections.Count == 0)
            {
                return new ServiceResult<List<SectionAvailabilityDto>>
                {
                    Success = true,
                    Data = new List<SectionAvailabilityDto>()
                };
            }

            // Same "completed prerequisites" lookup CreateEnrollmentForSelfAsync uses, computed
            // once here instead of once per candidate section.
            var completedCourseIds = await _context.Enrollments
                .Where(e => e.StudentID == student.ID && e.Status == EnrollmentStatus.Complete)
                .Select(e => e.Section.CourseID)
                .ToListAsync(cancellationToken);

            // Same "how many times have I taken this course" lookup, keyed by course this time
            // since we're checking many candidate sections instead of one.
            var attemptCountsByCourse = await _context.Enrollments
                .Where(e => e.StudentID == student.ID)
                .GroupBy(e => e.Section.CourseID)
                .Select(g => new { CourseID = g.Key, Count = g.Count() })
                .ToDictionaryAsync(g => g.CourseID, g => g.Count, cancellationToken);

            var totalRetakes = await _context.Enrollments
                   .CountAsync(e =>
                        e.StudentID == student.ID &&
                        e.AttemptNo > 1,
                        cancellationToken);


            var activeEnrollments = await _context.Enrollments
                .Where(e => e.StudentID == student.ID
                    && e.Status == EnrollmentStatus.Enrolled
                    && e.Section.SemesterID == semesterId)
                .Include(e => e.Section).ThenInclude(s => s.Course)
                .Include(e => e.Section).ThenInclude(s => s.Meetings)
                .ToListAsync(cancellationToken);

            var currentLoad = activeEnrollments.Sum(e => e.Section.Course.TAUCredits);
            var activeRetakesThisSemester = activeEnrollments.Count(e => e.AttemptNo > 1);
            var alreadyEnrolledSectionIds = activeEnrollments.Select(e => e.SectionID).ToHashSet();

            // Same GPA-banded policy lookup, batched per distinct university instead of per section.
            var universityIds = sections.Select(s => s.Course.Department.University.ID).Distinct().ToList();
            var policies = await _context.UniversityGpaPolicies
                .Where(p => universityIds.Contains(p.UniversityID))
                .ToListAsync(cancellationToken);

            var result = new List<SectionAvailabilityDto>();

            foreach (var section in sections)
            {
                var university = section.Course.Department.University;
                var policy = policies.FirstOrDefault(p =>
                    p.UniversityID == university.ID &&
                    p.MinCGPA <= (student.CurrentCGPA ?? 0) &&
                    p.MaxCGPA >= (student.CurrentCGPA ?? 0));

                var maxCredits = policy?.MaxCreditsPerSemester ?? university.MaxCreditsPerSemester;
                var maxRetakesPerSemester = policy?.MaxRetakesPerSemester ?? university.MaxRetakesPerSemester;

                var enrolledCount = section.Enrollments.Count(e => e.Status == EnrollmentStatus.Enrolled);
                var previousAttempts = attemptCountsByCourse.TryGetValue(section.CourseID, out var attempts) ? attempts : 0;

                string? reason = null;

                if (alreadyEnrolledSectionIds.Contains(section.ID))
                {
                    reason = "You are already enrolled in this section.";
                }
                else if (enrolledCount >= section.Capacity)
                {
                    reason = "This section is full.";
                }
                else if (CheckRegistrationWindow(section, DateTime.UtcNow) is string windowReason)
                {
                    reason = windowReason;
                }
                else
                {
                    var requiredCourseIds = section.Course.Prerequisites.Select(cp => cp.PreCourseID).ToList();
                    var missingPrereqs = requiredCourseIds.Except(completedCourseIds).ToList();

                    var conflictCourseCode = FindScheduleConflict(
                        section.Meetings,
                        activeEnrollments.Select(e => e.Section));

                    if (missingPrereqs.Count > 0)
                        reason = "You have not completed all prerequisite courses.";
                    else if (conflictCourseCode != null)
                        reason = $"This section's schedule conflicts with {conflictCourseCode}, which you're already enrolled in.";
                    else if (currentLoad + section.Course.TAUCredits > maxCredits)
                        reason = $"Enrolling would exceed your {maxCredits}-credit limit for this semester.";
                    else if (previousAttempts > 0 && totalRetakes >= university.MaxRetakes)
                        reason = $"You have reached the maximum of {university.MaxRetakes} lifetime retakes.";

                    else if (previousAttempts > 0 && activeRetakesThisSemester >= maxRetakesPerSemester)
                        reason = $"You may only retake {maxRetakesPerSemester} course(s) per semester.";
                }

                result.Add(new SectionAvailabilityDto(
                    section.ID,
                    section.Course.CourseCode,
                    section.Course.CourseName,
                    section.SectionCode,
                    section.Capacity,
                    enrolledCount,
                    reason == null,
                    reason,
                    section.Course.TAUCredits,
                    FormatInstructor(section.Staff),
                    FormatSchedule(section.Meetings)
                ));
            }

            return new ServiceResult<List<SectionAvailabilityDto>> { Success = true, Data = result };
        }
        public async Task<ServiceResult<EnrollmentDto>> CreateEnrollmentForSelfAsync(
            CallerContext caller,
            EnrollmentCreateDto request,
            CancellationToken cancellationToken = default)
        {
            var student = await _context.Students
                .FirstOrDefaultAsync(s => s.PersonID == caller.PersonId, cancellationToken);

            if (student == null)
                return Fail<EnrollmentDto>(ErrorType.Forbidden, "No student record is associated with this account.");

            var sectionExists = await _context.Sections.AnyAsync(s => s.ID == request.SectionID, cancellationToken);
            if (!sectionExists)
                return Fail<EnrollmentDto>(ErrorType.NotFound, "Section not found.");

            await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
            try
            {
                await _context.Database.ExecuteSqlInterpolatedAsync(
                    $"SELECT 1 FROM \"Sections\" WHERE \"ID\" = {request.SectionID} FOR UPDATE",
                    cancellationToken);
                await _context.Database.ExecuteSqlInterpolatedAsync(
                    $"SELECT 1 FROM \"Students\" WHERE \"ID\" = {student.ID} FOR UPDATE",
                    cancellationToken);

                var section = await _context.Sections
                .Include(s => s.Course).ThenInclude(c => c.Prerequisites).ThenInclude(cp => cp.PreCourse)
                .Include(s => s.Enrollments)
                .Include(s => s.Meetings)
                .Include(s => s.Semester)
                .FirstOrDefaultAsync(s => s.ID == request.SectionID, cancellationToken);

                if (section == null)
                    return Fail<EnrollmentDto>(ErrorType.NotFound, "Section not found.");

                int activeCount = section.Enrollments.Count(e => e.Status == EnrollmentStatus.Enrolled);
                if (activeCount >= section.Capacity)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Fail<EnrollmentDto>(ErrorType.Conflict, "This section is full.");
                }

                var windowReason = CheckRegistrationWindow(section, DateTime.UtcNow);
                if (windowReason != null)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Fail<EnrollmentDto>(ErrorType.Conflict, windowReason);
                }
                bool alreadyEnrolled = await _context.Enrollments.AnyAsync(e =>
                    e.StudentID == student.ID &&
                    e.SectionID == request.SectionID &&
                    e.Status == EnrollmentStatus.Enrolled, cancellationToken);

                if (alreadyEnrolled)
                {

                    return Fail<EnrollmentDto>(ErrorType.Conflict, "You are already enrolled in this section.");
                }
                var requiredCourseIds = section.Course.Prerequisites.Select(cp => cp.PreCourseID).ToList();
                if (requiredCourseIds.Count > 0)
                {
                    var completedCourseIds = await _context.Enrollments
                        .Where(e => e.StudentID == student.ID && e.Status == EnrollmentStatus.Complete)
                        .Select(e => e.Section.CourseID)
                        .ToListAsync(cancellationToken);

                    var missing = requiredCourseIds.Except(completedCourseIds).ToList();
                    if (missing.Count > 0)
                    {
                        await transaction.RollbackAsync(cancellationToken);
                        return Fail<EnrollmentDto>(ErrorType.Conflict, "You have not completed all prerequisite courses.");
                    }
                }

                var enrolledSectionsThisSemester = await _context.Enrollments
                    .Where(e => e.StudentID == student.ID
                        && e.Status == EnrollmentStatus.Enrolled
                        && e.Section.SemesterID == section.SemesterID)
                    .Include(e => e.Section).ThenInclude(s => s.Meetings)
                    .Include(e => e.Section).ThenInclude(s => s.Course)
                    .Select(e => e.Section)
                    .ToListAsync(cancellationToken);

                var conflictCourseCode = FindScheduleConflict(section.Meetings, enrolledSectionsThisSemester);
                if (conflictCourseCode != null)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Fail<EnrollmentDto>(ErrorType.Conflict,
                        $"This section's schedule conflicts with {conflictCourseCode}, which you're already enrolled in.");
                }

                int previousAttempts = await _context.Enrollments
                    .CountAsync(e =>
                    e.StudentID == student.ID &&
                    e.Section.CourseID == section.CourseID,
                    cancellationToken);

                // Total number of retakes this student has used across all courses and all semesters.
                int totalRetakes = await _context.Enrollments
                    .CountAsync(e =>
                        e.StudentID == student.ID &&
                        e.AttemptNo > 1,
                        cancellationToken);

                var university = await _context.Departments
                    .Where(d => d.ID == section.Course.DepartmentID)
                    .Select(d => d.University)
                    .FirstAsync(cancellationToken);

                var policy = await _context.UniversityGpaPolicies
                    .Where(p => p.UniversityID == university.ID
                        && p.MinCGPA <= (student.CurrentCGPA ?? 0)
                        && p.MaxCGPA >= (student.CurrentCGPA ?? 0))
                    .FirstOrDefaultAsync(cancellationToken);

                var maxCredits = policy?.MaxCreditsPerSemester ?? university.MaxCreditsPerSemester;
                var maxRetakes = policy?.MaxRetakesPerSemester ?? university.MaxRetakesPerSemester;

                var currentLoad = await _context.Enrollments
                    .Where(e => e.StudentID == student.ID
                        && e.Status == EnrollmentStatus.Enrolled
                        && e.Section.SemesterID == section.SemesterID)
                    .SumAsync(e => (decimal?)e.Section.Course.TAUCredits, cancellationToken) ?? 0;

                if (currentLoad + section.Course.TAUCredits > maxCredits)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Fail<EnrollmentDto>(ErrorType.Conflict,
                        $"Enrolling would exceed your {maxCredits}-credit limit for this semester.");
                }

                if (previousAttempts > 0)
                {
                    // MaxRetakes = lifetime limit across ALL courses and ALL semesters.
                    if (totalRetakes >= university.MaxRetakes)
                    {
                        await transaction.RollbackAsync(cancellationToken);
                        return Fail<EnrollmentDto>(
                            ErrorType.Conflict,
                            $"You have reached the maximum of {university.MaxRetakes} lifetime retakes.");
                    }

                    // MaxRetakesPerSemester = limit across ALL courses in this semester.
                    var activeRetakesThisSemester = await _context.Enrollments
                        .CountAsync(e =>
                        e.StudentID == student.ID
                            && e.AttemptNo > 1
                            && e.Status == EnrollmentStatus.Enrolled
                            && e.Section.SemesterID == section.SemesterID,
                            cancellationToken);

                    if (activeRetakesThisSemester >= maxRetakes)
                    {
                        await transaction.RollbackAsync(cancellationToken);
                        return Fail<EnrollmentDto>(ErrorType.Conflict,
                            $"You may only retake {maxRetakes} course(s) per semester.");
                    }
                }

                var enrollment = new Enrollment
                {
                    StudentID = student.ID,
                    SectionID = request.SectionID,
                    Status = EnrollmentStatus.Enrolled,
                    EnrollDate = DateOnly.FromDateTime(DateTime.UtcNow),
                    AttemptNo = previousAttempts + 1
                };

                _context.Enrollments.Add(enrollment);

                try
                {
                    await _context.SaveChangesAsync(cancellationToken);
                }
                catch (DbUpdateException)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Fail<EnrollmentDto>(ErrorType.Conflict, "Could not create enrollment due to a data conflict.");
                }

                await transaction.CommitAsync(cancellationToken);

                await _auditLogService.LogAsync(
                    AuditEventType.EnrollmentCreated,
                    _httpContextAccessor.GetUserId(),
                    $"Created EnrollmentID {enrollment.ID} for StudentID {student.ID} in SectionID {request.SectionID}.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);

                var created = await _context.Enrollments
                    .AsNoTracking()
                    .Where(e => e.ID == enrollment.ID)
                    .Select(ProjectToDto)
                    .FirstAsync(cancellationToken);

                return new ServiceResult<EnrollmentDto> { Success = true, Data = created };
            }
            catch
            {
                await transaction.RollbackAsync(cancellationToken);
                throw;
            }
        }

        public async Task<ServiceResult<EnrollmentDto>> WithdrawEnrollmentForSelfAsync(
            CallerContext caller,
            int enrollmentId,
            CancellationToken cancellationToken = default)
        {
            var enrollment = await _context.Enrollments
                .Include(e => e.Student)
                .FirstOrDefaultAsync(e => e.ID == enrollmentId, cancellationToken);

            if (enrollment == null)
                return Fail<EnrollmentDto>(ErrorType.NotFound, "Enrollment not found.");

            if (enrollment.Student.PersonID != caller.PersonId)
                return Fail<EnrollmentDto>(ErrorType.Forbidden, "You cannot withdraw an enrollment that is not yours.");

            if (enrollment.Status != EnrollmentStatus.Enrolled)
                return Fail<EnrollmentDto>(ErrorType.Conflict, "Only active enrollments can be withdrawn.");

            enrollment.Status = EnrollmentStatus.Withdrawn;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail<EnrollmentDto>(ErrorType.Conflict, "This enrollment was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail<EnrollmentDto>(ErrorType.Conflict, "Could not withdraw enrollment due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.EnrollmentWithdrawn,
                _httpContextAccessor.GetUserId(),
                $"Withdrew EnrollmentID {enrollmentId}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            var updated = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.ID == enrollmentId)
                .Select(ProjectToDto)
                .FirstAsync(cancellationToken);

            return new ServiceResult<EnrollmentDto> { Success = true, Data = updated };
        }

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message) =>
            new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}