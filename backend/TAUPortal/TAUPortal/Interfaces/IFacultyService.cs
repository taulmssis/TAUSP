using TAUPortal.Dtos.Faculty;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IFacultyService
    {
        Task<List<FacultyDetailsDto>> GetFacultiesAsync();

        Task<FacultyDetailsDto?> GetFacultyByIdAsync(int facultyId);

        Task<FacultyDetailsDto?> CreateFacultyAsync(FacultyCreateDto request);

        Task<FacultyDetailsDto?> UpdateFacultyByIdAsync(
            int facultyId,
            FacultyUpdateDto request);

        Task<ServiceResult<FacultyDetailsDto>> DeleteFacultyAsync(
            int facultyId);
    }
}