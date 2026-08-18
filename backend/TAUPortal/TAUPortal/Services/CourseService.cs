using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Course;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class CourseService : ICourseService
    {
        private readonly TAUPortalDbContext _context;
        public CourseService(TAUPortalDbContext context) => _context = context;

        public async Task<List<CourseDto>> GetCoursesAsync()
        {
            return await _context.Courses
                .Include(c => c.Department)
                .Select(c => new CourseDto(
                    c.ID, c.CourseName, c.CourseCode,
                    c.DepartmentID, c.Department.DepartmentName,
                    c.TAUCredits, c.ECTSCredits))
                .ToListAsync();
        }

        public async Task<CourseDto?> GetCourseByIdAsync(int courseId)
        {
            var course = await _context.Courses
                .Include(c => c.Department)
                .FirstOrDefaultAsync(c => c.ID == courseId);

            if (course == null) return null;

            return new CourseDto(
                course.ID, course.CourseName, course.CourseCode,
                course.DepartmentID, course.Department.DepartmentName,
                course.TAUCredits, course.ECTSCredits);
        }

        public async Task<CourseDto?> CreateCourseAsync(CourseCreateDto request)
        {
            var department = await _context.Departments.FirstOrDefaultAsync(d => d.ID == request.DepartmentID);
            if (department == null) return null;

            bool duplicate = await _context.Courses.AnyAsync(c =>
                c.DepartmentID == request.DepartmentID && c.CourseCode == request.CourseCode);
            if (duplicate)
                throw new InvalidOperationException("A course with this code already exists in this department.");

            var course = new Course
            {
                CourseName = request.CourseName,
                CourseCode = request.CourseCode,
                DepartmentID = request.DepartmentID,
                TAUCredits = request.TAUCredits,
                ECTSCredits = request.ECTSCredits
            };

            _context.Courses.Add(course);
            await _context.SaveChangesAsync();

            return new CourseDto(
                course.ID, course.CourseName, course.CourseCode,
                course.DepartmentID, department.DepartmentName,
                course.TAUCredits, course.ECTSCredits);
        }

        public async Task<CourseDto?> UpdateCourseAsync(int courseId, CourseUpdateDto request)
        {
            var course = await _context.Courses
                .Include(c => c.Department)
                .FirstOrDefaultAsync(c => c.ID == courseId);
            if (course == null) return null;

            bool duplicate = await _context.Courses.AnyAsync(c =>
                c.ID != courseId && c.DepartmentID == course.DepartmentID && c.CourseCode == request.CourseCode);
            if (duplicate)
                throw new InvalidOperationException("A course with this code already exists in this department.");

            course.CourseName = request.CourseName;
            course.CourseCode = request.CourseCode;
            course.TAUCredits = request.TAUCredits;
            course.ECTSCredits = request.ECTSCredits;

            await _context.SaveChangesAsync();

            return new CourseDto(
                course.ID, course.CourseName, course.CourseCode,
                course.DepartmentID, course.Department.DepartmentName,
                course.TAUCredits, course.ECTSCredits);
        }

        public async Task<ServiceResult<CourseDto>> DeleteCourseAsync(int courseId)
        {
            var course = await _context.Courses
                .Include(c => c.Department)
                .FirstOrDefaultAsync(c => c.ID == courseId);

            if (course == null)
                return new ServiceResult<CourseDto> { Success = false, ErrorMessage = "Course not found." };

            var dto = new CourseDto(
                course.ID, course.CourseName, course.CourseCode,
                course.DepartmentID, course.Department.DepartmentName,
                course.TAUCredits, course.ECTSCredits);

            _context.Courses.Remove(course);
            await _context.SaveChangesAsync();

            return new ServiceResult<CourseDto> { Success = true, Data = dto };
        }
    }
}