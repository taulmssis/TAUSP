using TAUPortal.Dtos;
using TAUPortal.Dtos.Instructor;
using TAUPortal.Models.Common;
using TAUPortal.Dtos.Section;
using TAUPortal.Dtos.Student;

namespace TAUPortal.Interfaces
{
    public interface IInstructorService
    {
        Task<List<InstructorDetailsDto>> GetInstructorsAsync();
        Task<InstructorDetailsDto?> GetInstructorByIdAsync(int instructorId);
        Task<InstructorDetailsDto?> GetInstructorByPersonIdAsync(int personId);
        Task<List<SectionDetailsDto>> GetMySectionsAsync(int instructorId);
        Task<ServiceResult<List<StudentDetailsDto>>> GetMySectionStudentsAsync(int instructorId,
            int sectionId);
        Task<InstructorDetailsDto?> CreateInstructorAsync(InstructorCreateDto request);
        Task<InstructorDetailsDto?> UpdateInstructorAsync(int instructorId, InstructorUpdateDto request);
        Task<ServiceResult<InstructorDetailsDto>> DeleteInstructorAsync(int instructorId);
    }

}
