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
        public CourseService(TAUPortalDbContext context) => _context = context;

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
                return new ServiceResult<CourseDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Course not found."
                };


            return new ServiceResult<CourseDetailsDto>{ Success = true, Data = ToDto(course) };
        }
        public async Task<ServiceResult<CourseDetailsDto>> CreateCourseAsync(CourseCreateDto request, CancellationToken cancellationToken = default)
        {
            var department = await _context.Departments
                .FirstOrDefaultAsync(d => d.ID == request.DepartmentID, cancellationToken);
            if (department == null)
                return new ServiceResult<CourseDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Department not found."
                };

            bool duplicate = await _context.Courses.AnyAsync(c =>
                c.DepartmentID == request.DepartmentID && c.CourseCode == request.CourseCode, cancellationToken);
            if (duplicate)
                return new ServiceResult<CourseDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "A course with this code already exists in this department."
                };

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
            // The duplicate-code check above isn't atomic with this insert, so a second
            // request racing in between can still hit the unique index; convert that into
            // a clean Conflict instead of letting the exception bubble up unhandled.
            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return new ServiceResult<CourseDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "Could not create course due to a data conflict."
                };
            }

            return new ServiceResult<CourseDetailsDto> { Success = true, Data = ToDto(course) };
        }

        public async Task<ServiceResult<CourseDetailsDto>> UpdateCourseAsync(int courseId, CourseUpdateDto request, CancellationToken cancellationToken = default)
        {
            var course = await _context.Courses
                .Include(c => c.Department)
                .FirstOrDefaultAsync(c => c.ID == courseId, cancellationToken);
            if (course == null)
                return new ServiceResult<CourseDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Course not found."
                };

            bool duplicate = await _context.Courses.AnyAsync(c =>
                c.ID != courseId && c.DepartmentID == course.DepartmentID && c.CourseCode == request.CourseCode, cancellationToken);
            if (duplicate)
                return new ServiceResult<CourseDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "A course with this code already exists in this department."
                };

            course.CourseName = request.CourseName;
            course.CourseCode = request.CourseCode;
            course.TAUCredits = request.TAUCredits;
            course.ECTSCredits = request.ECTSCredits;

            // Same race as in CreateCourseAsync: the duplicate-code check above can be
            // stale by the time this save runs, so let the unique index be the final word
            // and translate its failure into a Conflict rather than a crash.
            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return new ServiceResult<CourseDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "Could not update course due to a data conflict."
                };
            }


            return new ServiceResult<CourseDetailsDto> { Success = true, Data = ToDto(course) };
        }

        public async Task<ServiceResult<CourseDetailsDto>> DeleteCourseAsync(int courseId, CancellationToken cancellationToken = default)
        {
            var course = await _context.Courses
                .Include(c => c.Department)
                .FirstOrDefaultAsync(c => c.ID == courseId, cancellationToken);

            if (course == null)
                return new ServiceResult<CourseDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Course not found."
                };


            var dto = ToDto(course);
            _context.Courses.Remove(course);

            // Sections reference Course with a Restrict delete behavior on purpose (see
            // TAUPortalDbContext), so deleting a course that still has sections throws
            // here instead of silently cascading away academic data.
            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return new ServiceResult<CourseDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "Cannot delete this course because related records still reference it."
                };
            }

            return new ServiceResult<CourseDetailsDto> { Success = true, Data = dto };
        }
    }
}
