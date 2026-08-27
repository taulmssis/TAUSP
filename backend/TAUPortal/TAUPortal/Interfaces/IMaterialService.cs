using TAUPortal.Dtos.Material;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IMaterialService
    {
        Task<ServiceResult<List<CourseMaterialDto>>> GetForSectionAsync(
            int sectionId,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<CourseMaterialDto>> AddAsync(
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
