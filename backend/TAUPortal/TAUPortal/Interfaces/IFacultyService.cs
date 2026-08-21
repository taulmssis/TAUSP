using TAUPortal.Dtos.Faculty;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IFacultyService
    {
        Task<List<FacultyDetailsDto>> GetFacultiesAsync(CancellationToken cancellationToken = default);
        Task<ServiceResult<FacultyDetailsDto>> GetFacultyByIdAsync(int facultyId, CancellationToken cancellationToken = default);
        Task<ServiceResult<FacultyDetailsDto>> CreateFacultyAsync(FacultyCreateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<FacultyDetailsDto>> UpdateFacultyByIdAsync(int facultyId, FacultyUpdateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<FacultyDetailsDto>> DeleteFacultyAsync(int facultyId, CancellationToken cancellationToken = default);
    }
}
