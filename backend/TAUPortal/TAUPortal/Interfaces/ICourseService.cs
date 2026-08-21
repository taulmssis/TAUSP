using TAUPortal.Dtos.Course;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface ICourseService
    {
        Task<List<CourseDto>> GetCoursesAsync(CancellationToken cancellationToken = default);
        Task<ServiceResult<CourseDto>> GetCourseByIdAsync(int courseId, CancellationToken cancellationToken = default);
        Task<ServiceResult<CourseDto>> CreateCourseAsync(CourseCreateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<CourseDto>> UpdateCourseAsync(int courseId, CourseUpdateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<CourseDto>> DeleteCourseAsync(int courseId, CancellationToken cancellationToken = default);
    }
}
