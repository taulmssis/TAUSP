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
                e.UpdatedAt
            );

        private static readonly Func<Enrollment, EnrollmentDto> ToDto = ProjectToDto.Compile();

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
                .Where(e => e.StudentID == studentId)
                .OrderBy(e => e.ID)
                .Select(ProjectToDto)
                .ToListAsync(cancellationToken);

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

        public async Task<ServiceResult<EnrollmentDto>> CreateEnrollmentForSelfAsync(
            CallerContext caller,
            EnrollmentCreateDto request,
            CancellationToken cancellationToken = default)
        {
            var student = await _context.Students
                .FirstOrDefaultAsync(s => s.PersonID == caller.PersonId, cancellationToken);

            if (student == null)
                return Fail<EnrollmentDto>(ErrorType.Forbidden, "No student record is associated with this account.");

            var section = await _context.Sections
                .Include(s => s.Course).ThenInclude(c => c.Prerequisites).ThenInclude(cp => cp.PreCourse)
                .Include(s => s.Enrollments)
                .FirstOrDefaultAsync(s => s.ID == request.SectionID, cancellationToken);

            if (section == null)
                return Fail<EnrollmentDto>(ErrorType.NotFound, "Section not found.");

            int activeCount = section.Enrollments.Count(e => e.Status == EnrollmentStatus.Enrolled);
            if (activeCount >= section.Capacity)
                return Fail<EnrollmentDto>(ErrorType.Conflict, "This section is full.");

            bool alreadyEnrolled = await _context.Enrollments.AnyAsync(e =>
                e.StudentID == student.ID &&
                e.SectionID == request.SectionID &&
                e.Status == EnrollmentStatus.Enrolled, cancellationToken);

            if (alreadyEnrolled)
                return Fail<EnrollmentDto>(ErrorType.Conflict, "You are already enrolled in this section.");

            var requiredCourseIds = section.Course.Prerequisites.Select(cp => cp.PreCourseID).ToList();
            if (requiredCourseIds.Count > 0)
            {
                var completedCourseIds = await _context.Enrollments
                    .Where(e => e.StudentID == student.ID && e.Status == EnrollmentStatus.Complete)
                    .Select(e => e.Section.CourseID)
                    .ToListAsync(cancellationToken);

                var missing = requiredCourseIds.Except(completedCourseIds).ToList();
                if (missing.Count > 0)
                    return Fail<EnrollmentDto>(ErrorType.Conflict, "You have not completed all prerequisite courses.");
            }

            int previousAttempts = await _context.Enrollments
                .CountAsync(e => e.StudentID == student.ID && e.SectionID == request.SectionID, cancellationToken);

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
                return Fail<EnrollmentDto>(ErrorType.Conflict, "Could not create enrollment due to a data conflict.");
            }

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

            // ownership check — this is the critical line preventing Student A from withdrawing Student B's enrollment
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
