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

        // CHANGED: added CourseCode and Credits to the shared projection. Both are
        // simple single-hop scalar reads off Section.Course (CourseCode, TAUCredits),
        // so EF Core translates them into the same SQL join it already does for
        // CourseName/SectionCode - no behavior change for any of the six call sites
        // below, they just get two extra populated fields for free.
        //
        // Schedule and Instructor are NOT set here (left null via the DTO's
        // defaults) because they come from one-to-many navigations (Meetings,
        // Staff) that need in-memory formatting (DayOfWeek/TimeOnly text,
        // picking the Instructor-role staff member) which isn't reliably
        // translatable inside a single EF expression tree. They're filled in
        // afterward, only in GetEnrollmentsByStudentAsync (see below) - the
        // method behind the student's own "My Registered Courses" list - so
        // the other five consumers of ProjectToDto (admin listing, gradebook,
        // create/withdraw responses) are completely unaffected.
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

        // NEW: shared formatting helpers used by GetAvailableSectionsForSelfAsync and
        // GetEnrollmentsByStudentAsync so "Class Hours" and "Instructor" are built the
        // same way in both places. Both operate on already-materialized (in-memory)
        // collections, so ordinary TimeOnly/DayOfWeek formatting is safe here - this
        // is plain C#, not an IQueryable being translated to SQL.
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

        // NEW: true when any weekly meeting of `candidateMeetings` overlaps (same
        // DayOfWeek, overlapping time range) with any meeting of any section in
        // `enrolledSections`. Returns the conflicting course's code, or null if
        // there's no conflict. Used two ways: as a soft, explanatory reason in
        // GetAvailableSectionsForSelfAsync (so a clashing section already shows as
        // ineligible before the student tries it), and as a hard block in
        // CreateEnrollmentForSelfAsync (the eligibility list is only ever a UI
        // hint - a student calling POST /api/enrollments directly must be stopped
        // here too, not just steered away by the available-sections list).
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

            // CHANGED: only Enrolled rows now - previously this had no Status filter at
            // all, so a student who withdrew from a section and later re-enrolled in it
            // (two separate Enrollment rows: one Withdrawn, one Enrolled, same section)
            // showed up as two identical-looking course cards on both the Dashboard and
            // "My Courses" pages, which is what this was backing. Completed/Dropped rows
            // belong on the transcript (GetTranscriptAsync), not in "courses I'm
            // currently taking", so this now only returns the active ones.
            var enrollments = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.StudentID == studentId && e.Status == EnrollmentStatus.Enrolled)
                .OrderBy(e => e.ID)
                .Select(ProjectToDto)
                .ToListAsync(cancellationToken);

            // CHANGED: this method backs GET /api/students/me/enrollment, which is what
            // the redesigned Registration/Enrollment page's "My Registered Courses"
            // cards and credit-limit stat read. Schedule/Instructor aren't in
            // ProjectToDto (see comment above it), so fetch them here in one extra
            // batched query keyed by the distinct SectionIDs already in the result,
            // instead of once per row, and merge with `with` (records support
            // non-destructive updates, so this doesn't touch the other fields).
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

            // CHANGED: added .Include(s => s.Meetings) and .Include(s => s.Staff)
            // .ThenInclude(st => st.Person) so Schedule and Instructor can be built
            // below for the section-detail modal on the redesigned Available
            // Sections cards. Everything else about this query is unchanged.
            var sections = await _context.Sections
                .Where(s => s.SemesterID == semesterId)
                .Include(s => s.Course).ThenInclude(c => c.Prerequisites)
                .Include(s => s.Course).ThenInclude(c => c.Department).ThenInclude(d => d.University)
                .Include(s => s.Enrollments)
                .Include(s => s.Meetings)
                .Include(s => s.Staff).ThenInclude(st => st.Person)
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

            // Same "current semester load" CreateEnrollmentForSelfAsync computes, plus which
            // sections the student is already enrolled in this semester.
            // CHANGED: added .Include(e => e.Section).ThenInclude(s => s.Meetings) so
            // FindScheduleConflict (below) has something to compare candidate sections
            // against - this was the only place activeEnrollments' sections didn't
            // already carry their meeting times.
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
                else
                {
                    var requiredCourseIds = section.Course.Prerequisites.Select(cp => cp.PreCourseID).ToList();
                    var missingPrereqs = requiredCourseIds.Except(completedCourseIds).ToList();

                    // NEW: a schedule clash with an already-enrolled section is a hard
                    // incompatibility (unlike the credit-limit/retake checks below, which
                    // are policy limits), so it's checked right after prerequisites and
                    // before those - the section is not actually available to overlap
                    // with the credit budget it might have "fit" into.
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

                // CHANGED: added .Include(s => s.Meetings) so the schedule-conflict
                // check below has this section's meeting times to compare with.
                var section = await _context.Sections
                .Include(s => s.Course).ThenInclude(c => c.Prerequisites).ThenInclude(cp => cp.PreCourse)
                .Include(s => s.Enrollments)
                .Include(s => s.Meetings)
                .FirstOrDefaultAsync(s => s.ID == request.SectionID, cancellationToken);

                if (section == null)
                    return Fail<EnrollmentDto>(ErrorType.NotFound, "Section not found.");

                int activeCount = section.Enrollments.Count(e => e.Status == EnrollmentStatus.Enrolled);
                if (activeCount >= section.Capacity)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Fail<EnrollmentDto>(ErrorType.Conflict, "This section is full.");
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

                // NEW: hard block on a schedule clash with a section the student is
                // currently enrolled in this same semester. This is the actual
                // enforcement - GetAvailableSectionsForSelfAsync's equivalent check
                // is only a UI hint (marks the card ineligible before the student
                // tries), so a request hitting this endpoint directly must be
                // stopped here too.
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