using TAUPortal.Dtos.University;

namespace TAUPortal.Interfaces
{
    public interface IUniversityService
    {
        Task<List<UniversityDetailsDto>> GetUniversitiesAsync(CancellationToken cancellationToken = default);
        Task<ServiceResult<UniversityDetailsDto>> GetUniversityByIdAsync(int universityId, CancellationToken cancellationToken = default);
        Task<ServiceResult<UniversityDetailsDto>> CreateUniversityAsync(UniversityCreateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<UniversityDetailsDto>> UpdateUniversityAsync(int universityId, UniversityUpdateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<UniversityDetailsDto>> DeleteUniversityAsync(int universityId, CancellationToken cancellationToken = default);
    }
}
