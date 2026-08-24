using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Course;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class CourseService : ICourseService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public CourseService(
            TAUPortalDbContext context,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
        }

        private static CourseDetailsDto ToDto(Course course) => new(
            course.ID, course.CourseName, course.CourseCode,
            course.DepartmentID, course.Department.DepartmentName,
            course.TAUCredits, course.ECTSCredits);

        public async Task<List<CourseDetailsDto>> GetCoursesAsync(CancellationToken cancellationToken = default)
        {
            return await _context.Courses
                .Include(c => c.Department)
                .Select(c => new CourseDetailsDto(
                    c.ID, c.CourseName, c.CourseCode,
                    c.DepartmentID, c.Department.DepartmentName,
                    c.TAUCredits, c.ECTSCredits))
                .ToListAsync(cancellationToken);
        }

        public async Task<ServiceResult<CourseDetailsDto>> GetCourseByIdAsync(int courseId, CancellationToken cancellationToken = default)
        {
            var course = await _context.Courses
                .Include(c => c.Department)
                .FirstOrDefaultAsync(c => c.ID == courseId, cancellationToken);

            if (course == null)
                return Fail<CourseDetailsDto>(ErrorType.NotFound, "Course not found.");


            return new ServiceResult<CourseDetailsDto>{ Success = true, Data = ToDto(course) };
        }
        public async Task<ServiceResult<CourseDetailsDto>> CreateCourseAsync(CourseCreateDto request, CancellationToken cancellationToken = default)
        {
            var department = await _context.Departments
                .FirstOrDefaultAsync(d => d.ID == request.DepartmentID, cancellationToken);
            if (department == null)
                return Fail<CourseDetailsDto>(ErrorType.NotFound, "Department not found.");

            bool duplicate = await _context.Courses.AnyAsync(c =>
                c.DepartmentID == request.DepartmentID && c.CourseCode == request.CourseCode, cancellationToken);
            if (duplicate)
                return Fail<CourseDetailsDto>(ErrorType.Conflict, "A course with this code already exists in this department.");

            var course = new Course
            {
                CourseName = request.CourseName,
                CourseCode = request.CourseCode,
                DepartmentID = request.DepartmentID,
                TAUCredits = request.TAUCredits,
                ECTSCredits = request.ECTSCredits,
                Department = department
            };

            _context.Courses.Add(course);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<CourseDetailsDto>(ErrorType.Conflict, "Could not create course due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.CourseCreated,
                _httpContextAccessor.GetUserId(),
                $"Created CourseID {course.ID} ({course.CourseCode} - {course.CourseName}).",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<CourseDetailsDto> { Success = true, Data = ToDto(course) };
        }

        public async Task<ServiceResult<CourseDetailsDto>> UpdateCourseAsync(int courseId, CourseUpdateDto request, CancellationToken cancellationToken = default)
        {
            var course = await _context.Courses
                .Include(c => c.Department)
                .FirstOrDefaultAsync(c => c.ID == courseId, cancellationToken);
            if (course == null)
                return Fail<CourseDetailsDto>(ErrorType.NotFound, "Course not found.");

            bool duplicate = await _context.Courses.AnyAsync(c =>
                c.ID != courseId && c.DepartmentID == course.DepartmentID && c.CourseCode == request.CourseCode, cancellationToken);
            if (duplicate)
                return Fail<CourseDetailsDto>(ErrorType.Conflict, "A course with this code already exists in this department.");

            course.CourseName = request.CourseName;
            course.CourseCode = request.CourseCode;
            course.TAUCredits = request.TAUCredits;
            course.ECTSCredits = request.ECTSCredits;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail<CourseDetailsDto>(ErrorType.Conflict, "This course was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail<CourseDetailsDto>(ErrorType.Conflict, "Could not update course due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.CourseUpdated,
                _httpContextAccessor.GetUserId(),
                $"Updated CourseID {course.ID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<CourseDetailsDto> { Success = true, Data = ToDto(course) };
        }

        public async Task<ServiceResult<CourseDetailsDto>> DeleteCourseAsync(int courseId, CancellationToken cancellationToken = default)
        {
            var course = await _context.Courses
                .Include(c => c.Department)
                .FirstOrDefaultAsync(c => c.ID == courseId, cancellationToken);

            if (course == null)
                return Fail<CourseDetailsDto>(ErrorType.NotFound, "Course not found.");


            var dto = ToDto(course);
            _context.Courses.Remove(course);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<CourseDetailsDto>(ErrorType.Conflict, "Cannot delete this course because related records still reference it.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.CourseDeleted,
                _httpContextAccessor.GetUserId(),
                $"Deleted CourseID {courseId} ({dto.CourseCode}).",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<CourseDetailsDto> { Success = true, Data = dto };
        }

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };

    }
}
