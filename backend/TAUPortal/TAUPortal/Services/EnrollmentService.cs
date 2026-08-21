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

        public EnrollmentService(TAUPortalDbContext context)
        {
            _context = context;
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
            CancellationToken cancellationToken = default)
        {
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
            CancellationToken cancellationToken = default)
        {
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
            CancellationToken cancellationToken = default)
        {
            var enrollment = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.ID == id)
                .Select(ProjectToDto)
                .FirstOrDefaultAsync(cancellationToken);

            if (enrollment == null)
                return new ServiceResult<EnrollmentDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Enrollment not found."
                };

            return new ServiceResult<EnrollmentDto>
            {
                Success = true,
                Data = enrollment
            };
        }
        public async Task<ServiceResult<EnrollmentDto>> CreateEnrollmentForSelfAsync(
            int callerPersonId,
            EnrollmentCreateDto request,
            CancellationToken cancellationToken = default)
        {
            var student = await _context.Students
                .FirstOrDefaultAsync(s => s.PersonID == callerPersonId, cancellationToken);

            if (student == null)
                return new ServiceResult<EnrollmentDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Forbidden,
                    ErrorMessage = "No student record is associated with this account."
                };

            var section = await _context.Sections
                .Include(s => s.Course).ThenInclude(c => c.Prerequisites).ThenInclude(cp => cp.PreCourse)
                .Include(s => s.Enrollments)
                .FirstOrDefaultAsync(s => s.ID == request.SectionID, cancellationToken);

            if (section == null)
                return new ServiceResult<EnrollmentDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Section not found."
                };

            int activeCount = section.Enrollments.Count(e => e.Status == EnrollmentStatus.Enrolled);
            if (activeCount >= section.Capacity)
                return new ServiceResult<EnrollmentDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "This section is full."
                };

            bool alreadyEnrolled = await _context.Enrollments.AnyAsync(e =>
                e.StudentID == student.ID &&
                e.SectionID == request.SectionID &&
                e.Status == EnrollmentStatus.Enrolled, cancellationToken);

            if (alreadyEnrolled)
                return new ServiceResult<EnrollmentDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "You are already enrolled in this section."
                };

            var requiredCourseIds = section.Course.Prerequisites.Select(cp => cp.PreCourseID).ToList();
            if (requiredCourseIds.Count > 0)
            {
                var completedCourseIds = await _context.Enrollments
                    .Where(e => e.StudentID == student.ID && e.Status == EnrollmentStatus.Complete)
                    .Select(e => e.Section.CourseID)
                    .ToListAsync(cancellationToken);

                var missing = requiredCourseIds.Except(completedCourseIds).ToList();
                if (missing.Count > 0)
                    return new ServiceResult<EnrollmentDto>
                    {
                        Success = false,
                        ErrorType = ErrorType.Conflict,
                        ErrorMessage = "You have not completed all prerequisite courses."
                    };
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
                return new ServiceResult<EnrollmentDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "Could not create enrollment due to a data conflict."
                };
            }

            var created = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.ID == enrollment.ID)
                .Select(ProjectToDto)
                .FirstAsync(cancellationToken);

            return new ServiceResult<EnrollmentDto> { Success = true, Data = created };
        }

        public async Task<ServiceResult<EnrollmentDto>> WithdrawEnrollmentForSelfAsync(
            int callerPersonId,
            int enrollmentId,
            CancellationToken cancellationToken = default)
        {
            var enrollment = await _context.Enrollments
                .Include(e => e.Student)
                .FirstOrDefaultAsync(e => e.ID == enrollmentId, cancellationToken);

            if (enrollment == null)
                return new ServiceResult<EnrollmentDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Enrollment not found."
                };

            // ownership check — this is the critical line preventing Student A from withdrawing Student B's enrollment
            if (enrollment.Student.PersonID != callerPersonId)
                return new ServiceResult<EnrollmentDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Forbidden,
                    ErrorMessage = "You cannot withdraw an enrollment that is not yours."
                };

            if (enrollment.Status != EnrollmentStatus.Enrolled)
                return new ServiceResult<EnrollmentDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "Only active enrollments can be withdrawn."
                };

            enrollment.Status = EnrollmentStatus.Withdrawn;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return new ServiceResult<EnrollmentDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "This enrollment was modified by someone else. Please reload and try again."
                };
            }

            var updated = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.ID == enrollmentId)
                .Select(ProjectToDto)
                .FirstAsync(cancellationToken);

            return new ServiceResult<EnrollmentDto> { Success = true, Data = updated };
        }
    }
}