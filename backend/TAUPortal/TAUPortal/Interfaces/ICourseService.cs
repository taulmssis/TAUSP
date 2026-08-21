using TAUPortal.Dtos.Course;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface ICourseService
    {
        Task<List<CourseDetailsDto>> GetCoursesAsync();
        Task<CourseDetailsDto?> GetCourseByIdAsync(int courseId);
        Task<CourseDetailsDto?> CreateCourseAsync(CourseCreateDto request);
        Task<CourseDetailsDto?> UpdateCourseAsync(int courseId, CourseUpdateDto request);
        Task<ServiceResult<CourseDetailsDto>> DeleteCourseAsync(int courseId);
    }
}
