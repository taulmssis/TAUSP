using TAUPortal.Dtos.Course;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface ICourseService
    {
        Task<List<CourseDto>> GetCoursesAsync();
        Task<CourseDto?> GetCourseByIdAsync(int courseId);
        Task<CourseDto?> CreateCourseAsync(CourseCreateDto request);
        Task<CourseDto?> UpdateCourseAsync(int courseId, CourseUpdateDto request);
        Task<ServiceResult<CourseDto>> DeleteCourseAsync(int courseId);
    }
}
