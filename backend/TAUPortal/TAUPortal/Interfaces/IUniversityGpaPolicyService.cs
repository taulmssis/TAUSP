using TAUPortal.Dtos.UniversityGpaPolicy;

namespace TAUPortal.Interfaces
{
    public interface IUniversityGpaPolicyService
    {
        Task<List<UniversityGpaPolicyDetailsDto>> GetGpaPoliciesAsync(CancellationToken cancellationToken = default);
        Task<List<UniversityGpaPolicyDetailsDto>> GetGpaPoliciesByUniversityAsync(int universityId, CancellationToken cancellationToken = default);
        Task<ServiceResult<UniversityGpaPolicyDetailsDto>> GetGpaPolicyByIdAsync(int policyId, CancellationToken cancellationToken = default);
        Task<ServiceResult<UniversityGpaPolicyDetailsDto>> CreateGpaPolicyAsync(UniversityGpaPolicyCreateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<UniversityGpaPolicyDetailsDto>> UpdateGpaPolicyAsync(int policyId, UniversityGpaPolicyUpdateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<UniversityGpaPolicyDetailsDto>> DeleteGpaPolicyAsync(int policyId, CancellationToken cancellationToken = default);
    }
}
