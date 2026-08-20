using TAUPortal.Dtos.Semester;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface ISemesterService
    {
        Task<List<SemesterDto>> GetSemestersAsync();
        Task<SemesterDto?> GetSemesterByIdAsync(int semesterId);
        Task<SemesterDto> CreateSemesterAsync(SemesterCreateDto request);
        Task<ServiceResult<SemesterDto>> UpdateSemesterAsync(int semesterId, SemesterUpdateDto request);
        Task<ServiceResult<SemesterDto>> DeleteSemesterAsync(int semesterId);
    }
}