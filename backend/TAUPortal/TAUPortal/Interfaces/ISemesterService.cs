using TAUPortal.Dtos.Semester;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface ISemesterService
    {
        Task<List<SemesterDto>> GetSemestersAsync(CancellationToken cancellationToken = default);
        Task<ServiceResult<SemesterDto>> GetSemesterByIdAsync(int semesterId, CancellationToken cancellationToken = default);
        Task<ServiceResult<SemesterDto>> CreateSemesterAsync(SemesterCreateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<SemesterDto>> UpdateSemesterAsync(int semesterId, SemesterUpdateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<SemesterDto>> DeleteSemesterAsync(int semesterId, CancellationToken cancellationToken = default);
        Task<ServiceResult<SemesterDto>> SetRegistrationWindowAsync(int semesterId, SemesterRegistrationWindowDto request, CancellationToken cancellationToken = default);
    }
}
