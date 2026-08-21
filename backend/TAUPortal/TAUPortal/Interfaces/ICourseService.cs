using TAUPortal.Dtos.Course;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface ICourseService
    {
        Task<List<CourseDetailsDto>> GetCoursesAsync(
            CancellationToken cancellationToken = default);
        Task<ServiceResult<CourseDetailsDto>> GetCourseByIdAsync(
            int courseId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<CourseDetailsDto>> CreateCourseAsync(
            CourseCreateDto request,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<CourseDetailsDto>> UpdateCourseAsync(
            int courseId,
            CourseUpdateDto request,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<CourseDetailsDto>> DeleteCourseAsync(
            int courseId,
            CancellationToken cancellationToken = default);
    }
}
