using TAUPortal.Dtos;
using TAUPortal.Dtos.Instructor;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IInstructorService
    {
        Task<List<InstructorDetailsDto>> GetInstructorsAsync();
        Task<InstructorDetailsDto?> GetInstructorByIdAsync(int instructorId);
        Task<InstructorDetailsDto?> GetInstructorByPersonIdAsync(int personId);
        Task<InstructorDetailsDto?> CreateInstructorAsync(InstructorCreateDto request);
        Task<InstructorDetailsDto?> UpdateInstructorAsync(int instructorId, InstructorUpdateDto request);
        Task<ServiceResult<InstructorDetailsDto>> DeleteInstructorAsync(int instructorId);
    }

}
