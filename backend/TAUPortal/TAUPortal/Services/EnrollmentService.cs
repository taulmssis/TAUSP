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

        private async Task<bool> IsDepartmentHeadOfSectionAsync(
            int personId,
            int sectionId,
            CancellationToken cancellationToken)
        {
            var instructorId = await _context.Instructors
                .Where(i => i.PersonID == personId)
                .Select(i => (int?)i.ID)
                .FirstOrDefaultAsync(cancellationToken);

            if (instructorId == null)
                return false;

            var departmentId = await _context.Sections
                .Where(s => s.ID == sectionId)
                .Select(s => (int?)s.Course.DepartmentID)
                .FirstOrDefaultAsync(cancellationToken);

            if (departmentId == null)
                return false;

            return await _context.Departments.AnyAsync(d =>
                d.ID == departmentId && d.DepartmentHeadID == instructorId, cancellationToken);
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
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, sectionId, cancellationToken) ||
                await IsDepartmentHeadOfSectionAsync(caller.PersonId, sectionId, cancellationToken);

            if (!authorized)
                return Fail<List<EnrollmentDto>>(ErrorType.Forbidden, "You are not assigned to this section.");

            var enrollments = await _context.Enrollments
                .AsNoTracking()
                // FIX: was missing the status filter, so withdrawn/dropped rows showed up as enrolled.
                // CHANGED: PendingWithdrawal students still hold their seat until the
                // Department Head accepts the drop, so they stay in the active roster.
                .Where(e => e.SectionID == sectionId &&
                    (e.Status == EnrollmentStatus.Enrolled || e.Status == EnrollmentStatus.PendingWithdrawal))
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

            var completedCourseIds = await _context.Enrollments
                .Where(e => e.StudentID == student.ID && e.Status == EnrollmentStatus.Complete)
                .Select(e => e.Section.CourseID)
                .ToListAsync(cancellationToken);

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


            // CHANGED: a pending drop request doesn't free up the seat until the
            // Department Head accepts it, so PendingWithdrawal still counts toward
            // this student's credit load and schedule-conflict checks below.
            var activeEnrollments = await _context.Enrollments
                .Where(e => e.StudentID == student.ID
                    && (e.Status == EnrollmentStatus.Enrolled || e.Status == EnrollmentStatus.PendingWithdrawal)
                    && e.Section.SemesterID == semesterId)
                .Include(e => e.Section).ThenInclude(s => s.Course)
                .Include(e => e.Section).ThenInclude(s => s.Meetings)
                .ToListAsync(cancellationToken);

            var currentLoad = activeEnrollments.Sum(e => e.Section.Course.TAUCredits);
            var activeRetakesThisSemester = activeEnrollments.Count(e => e.AttemptNo > 1);


            var alreadyEnrolledSectionIds = await _context.Enrollments
                .Where(e => e.StudentID == student.ID
                    // CHANGED: a pending drop request (PendingWithdrawal) means the
                    // student still has this section - without this they'd see it
                    // as "available" again and could re-register while the drop is
                    // still awaiting Department Head approval.
                    && (e.Status == EnrollmentStatus.Enrolled
                        || e.Status == EnrollmentStatus.PendingApproval
                        || e.Status == EnrollmentStatus.PendingWithdrawal)
                    && e.Section.SemesterID == semesterId)
                .Select(e => e.SectionID)
                .ToListAsync(cancellationToken);
            var alreadyEnrolledSet = alreadyEnrolledSectionIds.ToHashSet();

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

                // CHANGED: a seat held by a pending drop request isn't free yet.
                var enrolledCount = section.Enrollments.Count(e =>
                    e.Status == EnrollmentStatus.Enrolled || e.Status == EnrollmentStatus.PendingWithdrawal);
                var previousAttempts = attemptCountsByCourse.TryGetValue(section.CourseID, out var attempts) ? attempts : 0;

                string? reason = null;

                if (alreadyEnrolledSet.Contains(section.ID))
                {
                    reason = "You are already enrolled in this section.";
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


                var windowReason = CheckRegistrationWindow(section, DateTime.UtcNow);
                if (windowReason != null)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Fail<EnrollmentDto>(ErrorType.Conflict, windowReason);
                }
                // CHANGED: also blocks re-registering into a section while a drop
                // request on it is still pending - see the matching fix in
                // GetAvailableSectionsForSelfAsync above.
                bool alreadyEnrolled = await _context.Enrollments.AnyAsync(e =>
                    e.StudentID == student.ID &&
                    e.SectionID == request.SectionID &&
                    (e.Status == EnrollmentStatus.Enrolled
                        || e.Status == EnrollmentStatus.PendingApproval
                        || e.Status == EnrollmentStatus.PendingWithdrawal), cancellationToken);

                if (alreadyEnrolled)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Fail<EnrollmentDto>(ErrorType.Conflict, "You already have a registration (pending or accepted) for this section.");
                }

                // Once dropped/withdrawn from this exact section, re-registering into it this semester is blocked.
                bool previouslyLeft = await _context.Enrollments.AnyAsync(e =>
                    e.StudentID == student.ID &&
                    e.SectionID == request.SectionID &&
                    (e.Status == EnrollmentStatus.Withdrawn || e.Status == EnrollmentStatus.Dropped), cancellationToken);

                if (previouslyLeft)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Fail<EnrollmentDto>(ErrorType.Conflict, "You cannot re-register for this section after dropping or withdrawing from it.");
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

                // CHANGED: a section with a pending drop request still counts for
                // schedule-conflict checking - the student hasn't actually left it yet.
                var enrolledSectionsThisSemester = await _context.Enrollments
                    .Where(e => e.StudentID == student.ID
                        && (e.Status == EnrollmentStatus.Enrolled || e.Status == EnrollmentStatus.PendingWithdrawal)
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
                        && (e.Status == EnrollmentStatus.Enrolled || e.Status == EnrollmentStatus.PendingWithdrawal)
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
                            && (e.Status == EnrollmentStatus.Enrolled || e.Status == EnrollmentStatus.PendingWithdrawal)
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
                    Status = EnrollmentStatus.PendingApproval,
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
                    $"Created EnrollmentID {enrollment.ID} for StudentID {student.ID} in SectionID {request.SectionID} (pending Department Head approval).",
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

        // CHANGED: dropping a course used to withdraw the student immediately. It's
        // now a REQUEST - same approval pattern as registering - so it only moves
        // the enrollment to PendingWithdrawal here; the Department Head's Accept
        // (below, AcceptWithdrawalAsync) is what actually sets it to Withdrawn.
        // Per the simplified policy (no separate Add-Drop period), a drop request
        // can only be submitted while the section's registration window is open -
        // the same window CreateEnrollmentForSelfAsync already checks for registering.
        public async Task<ServiceResult<EnrollmentDto>> WithdrawEnrollmentForSelfAsync(
            CallerContext caller,
            int enrollmentId,
            CancellationToken cancellationToken = default)
        {
            var enrollment = await _context.Enrollments
                .Include(e => e.Student)
                .Include(e => e.Section).ThenInclude(s => s.Semester)
                .FirstOrDefaultAsync(e => e.ID == enrollmentId, cancellationToken);

            if (enrollment == null)
                return Fail<EnrollmentDto>(ErrorType.NotFound, "Enrollment not found.");

            if (enrollment.Student.PersonID != caller.PersonId)
                return Fail<EnrollmentDto>(ErrorType.Forbidden, "You cannot withdraw an enrollment that is not yours.");

            if (enrollment.Status != EnrollmentStatus.Enrolled)
                return Fail<EnrollmentDto>(ErrorType.Conflict, "Only active enrollments can be dropped.");

            var windowReason = CheckRegistrationWindow(enrollment.Section, DateTime.UtcNow);
            if (windowReason != null)
                return Fail<EnrollmentDto>(ErrorType.Conflict, $"Courses can only be dropped during the registration period. {windowReason}");

            enrollment.Status = EnrollmentStatus.PendingWithdrawal;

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
                return Fail<EnrollmentDto>(ErrorType.Conflict, "Could not submit the drop request due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.EnrollmentWithdrawalRequested,
                _httpContextAccessor.GetUserId(),
                $"Requested withdrawal for EnrollmentID {enrollmentId}; pending Department Head approval.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            var updated = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.ID == enrollmentId)
                .Select(ProjectToDto)
                .FirstAsync(cancellationToken);

            return new ServiceResult<EnrollmentDto> { Success = true, Data = updated };
        }

        // --- Department Head drop-request approval ---

        public async Task<ServiceResult<EnrollmentDto>> AcceptWithdrawalAsync(
            CallerContext caller,
            int enrollmentId,
            CancellationToken cancellationToken = default)
        {
            var enrollment = await _context.Enrollments.FirstOrDefaultAsync(e => e.ID == enrollmentId, cancellationToken);

            if (enrollment == null)
                return Fail<EnrollmentDto>(ErrorType.NotFound, "Withdrawal request not found.");

            bool authorized = caller.IsAdmin ||
                await IsDepartmentHeadOfSectionAsync(caller.PersonId, enrollment.SectionID, cancellationToken);

            if (!authorized)
                return Fail<EnrollmentDto>(ErrorType.Forbidden, "You are not authorized to approve withdrawals for this section.");

            if (enrollment.Status != EnrollmentStatus.PendingWithdrawal)
                return Fail<EnrollmentDto>(ErrorType.Conflict, "Only pending withdrawal requests can be accepted.");

            // This is the moment the student actually leaves the section - same
            // audit event the old instant self-service withdraw used to log.
            enrollment.Status = EnrollmentStatus.Withdrawn;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<EnrollmentDto>(ErrorType.Conflict, "Could not accept this withdrawal due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.EnrollmentWithdrawn,
                _httpContextAccessor.GetUserId(),
                $"Accepted withdrawal request for EnrollmentID {enrollmentId}; student dropped from SectionID {enrollment.SectionID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            var updated = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.ID == enrollmentId)
                .Select(ProjectToDto)
                .FirstAsync(cancellationToken);

            return new ServiceResult<EnrollmentDto> { Success = true, Data = updated };
        }

        public async Task<ServiceResult<EnrollmentDto>> DeclineWithdrawalAsync(
            CallerContext caller,
            int enrollmentId,
            CancellationToken cancellationToken = default)
        {
            var enrollment = await _context.Enrollments.FirstOrDefaultAsync(e => e.ID == enrollmentId, cancellationToken);

            if (enrollment == null)
                return Fail<EnrollmentDto>(ErrorType.NotFound, "Withdrawal request not found.");

            bool authorized = caller.IsAdmin ||
                await IsDepartmentHeadOfSectionAsync(caller.PersonId, enrollment.SectionID, cancellationToken);

            if (!authorized)
                return Fail<EnrollmentDto>(ErrorType.Forbidden, "You are not authorized to decline withdrawals for this section.");

            if (enrollment.Status != EnrollmentStatus.PendingWithdrawal)
                return Fail<EnrollmentDto>(ErrorType.Conflict, "Only pending withdrawal requests can be declined.");

            // Declining just returns the student to their normal enrolled state -
            // nothing else changes for them.
            enrollment.Status = EnrollmentStatus.Enrolled;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<EnrollmentDto>(ErrorType.Conflict, "Could not decline this withdrawal due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.EnrollmentWithdrawalDeclined,
                _httpContextAccessor.GetUserId(),
                $"Declined withdrawal request for EnrollmentID {enrollmentId}; student remains enrolled in SectionID {enrollment.SectionID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            var updated = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.ID == enrollmentId)
                .Select(ProjectToDto)
                .FirstAsync(cancellationToken);

            return new ServiceResult<EnrollmentDto> { Success = true, Data = updated };
        }

        // --- Department Head registration approval ---

        public async Task<ServiceResult<EnrollmentDto>> AcceptRegistrationAsync(
            CallerContext caller,
            int enrollmentId,
            CancellationToken cancellationToken = default)
        {
            var enrollment = await _context.Enrollments
                .FirstOrDefaultAsync(e => e.ID == enrollmentId, cancellationToken);

            if (enrollment == null)
                return Fail<EnrollmentDto>(ErrorType.NotFound, "Registration not found.");

            bool authorized = caller.IsAdmin ||
                await IsDepartmentHeadOfSectionAsync(caller.PersonId, enrollment.SectionID, cancellationToken);

            if (!authorized)
                return Fail<EnrollmentDto>(ErrorType.Forbidden, "You are not authorized to approve registrations for this section.");

            if (enrollment.Status != EnrollmentStatus.PendingApproval)
                return Fail<EnrollmentDto>(ErrorType.Conflict, "Only pending registrations can be accepted.");

            await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
            try
            {
                await _context.Database.ExecuteSqlInterpolatedAsync(
                    $"SELECT 1 FROM \"Sections\" WHERE \"ID\" = {enrollment.SectionID} FOR UPDATE",
                    cancellationToken);

                var capacity = await _context.Sections
                    .Where(s => s.ID == enrollment.SectionID)
                    .Select(s => (int?)s.Capacity)
                    .FirstOrDefaultAsync(cancellationToken);

                if (capacity == null)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Fail<EnrollmentDto>(ErrorType.NotFound, "Section not found.");
                }

                // CHANGED: a seat with a pending drop request isn't free yet - counting
                // it here stops this section from being over-accepted past capacity
                // while a drop is still awaiting Department Head approval.
                int acceptedCount = await _context.Enrollments.CountAsync(e =>
                    e.SectionID == enrollment.SectionID &&
                    (e.Status == EnrollmentStatus.Enrolled || e.Status == EnrollmentStatus.PendingWithdrawal), cancellationToken);

                if (acceptedCount >= capacity.Value)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Fail<EnrollmentDto>(ErrorType.Conflict, "This section is already at capacity.");
                }

                enrollment.Status = EnrollmentStatus.Enrolled;
                enrollment.EnrollDate = DateOnly.FromDateTime(DateTime.UtcNow);

                try
                {
                    await _context.SaveChangesAsync(cancellationToken);
                }
                catch (DbUpdateException)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Fail<EnrollmentDto>(ErrorType.Conflict, "Could not accept this registration due to a data conflict.");
                }

                await transaction.CommitAsync(cancellationToken);

                await _auditLogService.LogAsync(
                    AuditEventType.EnrollmentRegistrationAccepted,
                    _httpContextAccessor.GetUserId(),
                    $"Accepted EnrollmentID {enrollmentId} into SectionID {enrollment.SectionID}.",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);

                var updated = await _context.Enrollments
                    .AsNoTracking()
                    .Where(e => e.ID == enrollmentId)
                    .Select(ProjectToDto)
                    .FirstAsync(cancellationToken);

                return new ServiceResult<EnrollmentDto> { Success = true, Data = updated };
            }
            catch
            {
                await transaction.RollbackAsync(cancellationToken);
                throw;
            }
        }

        public async Task<ServiceResult<EnrollmentDto>> DeclineRegistrationAsync(
            CallerContext caller,
            int enrollmentId,
            CancellationToken cancellationToken = default)
        {
            var enrollment = await _context.Enrollments.FirstOrDefaultAsync(e => e.ID == enrollmentId, cancellationToken);

            if (enrollment == null)
                return Fail<EnrollmentDto>(ErrorType.NotFound, "Registration not found.");

            bool authorized = caller.IsAdmin ||
                await IsDepartmentHeadOfSectionAsync(caller.PersonId, enrollment.SectionID, cancellationToken);

            if (!authorized)
                return Fail<EnrollmentDto>(ErrorType.Forbidden, "You are not authorized to decline registrations for this section.");

            if (enrollment.Status != EnrollmentStatus.PendingApproval)
                return Fail<EnrollmentDto>(ErrorType.Conflict, "Only pending registrations can be declined.");

            enrollment.Status = EnrollmentStatus.Declined;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<EnrollmentDto>(ErrorType.Conflict, "Could not decline this registration due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.EnrollmentRegistrationDeclined,
                _httpContextAccessor.GetUserId(),
                $"Declined EnrollmentID {enrollmentId} for SectionID {enrollment.SectionID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            var updated = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.ID == enrollmentId)
                .Select(ProjectToDto)
                .FirstAsync(cancellationToken);

            return new ServiceResult<EnrollmentDto> { Success = true, Data = updated };
        }
        public async Task<ServiceResult<EnrollmentDto>> CancelAcceptanceAsync(
            CallerContext caller,
            int enrollmentId,
            CancellationToken cancellationToken = default)
        {
            var enrollment = await _context.Enrollments.FirstOrDefaultAsync(e => e.ID == enrollmentId, cancellationToken);

            if (enrollment == null)
                return Fail<EnrollmentDto>(ErrorType.NotFound, "Registration not found.");

            bool authorized = caller.IsAdmin ||
                await IsDepartmentHeadOfSectionAsync(caller.PersonId, enrollment.SectionID, cancellationToken);

            if (!authorized)
                return Fail<EnrollmentDto>(ErrorType.Forbidden, "You are not authorized to modify registrations for this section.");

            if (enrollment.Status != EnrollmentStatus.Enrolled)
                return Fail<EnrollmentDto>(ErrorType.Conflict, "Only accepted (enrolled) registrations can be cancelled back to pending.");

            enrollment.Status = EnrollmentStatus.PendingApproval;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<EnrollmentDto>(ErrorType.Conflict, "Could not cancel this acceptance due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.EnrollmentAcceptanceCancelled,
                _httpContextAccessor.GetUserId(),
                $"Cancelled acceptance of EnrollmentID {enrollmentId} for SectionID {enrollment.SectionID}; returned to pending.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            var updated = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.ID == enrollmentId)
                .Select(ProjectToDto)
                .FirstAsync(cancellationToken);

            return new ServiceResult<EnrollmentDto> { Success = true, Data = updated };
        }

        public async Task<ServiceResult<AcceptAllResultDto>> AcceptAllForSectionAsync(
            CallerContext caller,
            int sectionId,
            CancellationToken cancellationToken = default)
        {
            bool authorized = caller.IsAdmin ||
                await IsDepartmentHeadOfSectionAsync(caller.PersonId, sectionId, cancellationToken);

            if (!authorized)
                return Fail<AcceptAllResultDto>(ErrorType.Forbidden, "You are not authorized to approve registrations for this section.");

            await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
            try
            {
                await _context.Database.ExecuteSqlInterpolatedAsync(
                    $"SELECT 1 FROM \"Sections\" WHERE \"ID\" = {sectionId} FOR UPDATE",
                    cancellationToken);

                var capacity = await _context.Sections
                    .Where(s => s.ID == sectionId)
                    .Select(s => (int?)s.Capacity)
                    .FirstOrDefaultAsync(cancellationToken);

                if (capacity == null)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Fail<AcceptAllResultDto>(ErrorType.NotFound, "Section not found.");
                }

                // CHANGED: same as AcceptRegistrationAsync above - a seat held by a
                // pending drop request isn't free yet.
                int acceptedCount = await _context.Enrollments.CountAsync(e =>
                    e.SectionID == sectionId &&
                    (e.Status == EnrollmentStatus.Enrolled || e.Status == EnrollmentStatus.PendingWithdrawal), cancellationToken);

                int remaining = Math.Max(0, capacity.Value - acceptedCount);

                var pending = await _context.Enrollments
                    .Where(e => e.SectionID == sectionId && e.Status == EnrollmentStatus.PendingApproval)
                    .OrderBy(e => e.ID)
                    .ToListAsync(cancellationToken);

                int toAccept = Math.Min(remaining, pending.Count);

                for (int i = 0; i < toAccept; i++)
                {
                    pending[i].Status = EnrollmentStatus.Enrolled;
                    pending[i].EnrollDate = DateOnly.FromDateTime(DateTime.UtcNow);
                }

                try
                {
                    await _context.SaveChangesAsync(cancellationToken);
                }
                catch (DbUpdateException)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return Fail<AcceptAllResultDto>(ErrorType.Conflict, "Could not accept registrations due to a data conflict.");
                }

                await transaction.CommitAsync(cancellationToken);

                await _auditLogService.LogAsync(
                    AuditEventType.EnrollmentRegistrationAccepted,
                    _httpContextAccessor.GetUserId(),
                    $"Accepted {toAccept} pending registration(s) for SectionID {sectionId} (Accept All).",
                    _httpContextAccessor.GetIpAddress(),
                    cancellationToken);

                return new ServiceResult<AcceptAllResultDto>
                {
                    Success = true,
                    Data = new AcceptAllResultDto(toAccept, pending.Count - toAccept)
                };
            }
            catch
            {
                await transaction.RollbackAsync(cancellationToken);
                throw;
            }
        }

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message) =>
            new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}