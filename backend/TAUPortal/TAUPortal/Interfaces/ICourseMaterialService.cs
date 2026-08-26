using TAUPortal.Dtos.CourseMaterial;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface ICourseMaterialService
    {
        Task<ServiceResult<List<CourseMaterialDto>>> GetBySectionIdAsync(
            int sectionId,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<CourseMaterialDto>> CreateAsync(
            int sectionId,
            CourseMaterialCreateDto request,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<CourseMaterialDto>> DeleteAsync(
            int materialId,
            CallerContext caller,
            CancellationToken cancellationToken = default);
    }
}
