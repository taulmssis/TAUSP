using TAUPortal.Dtos;
using TAUPortal.Dtos.Instructor;
using TAUPortal.Dtos.Section;
using TAUPortal.Dtos.Student;

namespace TAUPortal.Interfaces
{
    public interface IInstructorService
    {
        Task<ServiceResult<List<InstructorDetailsDto>>> GetInstructorsAsync(
            CancellationToken cancellationToken = default);
        Task<ServiceResult<InstructorDetailsDto>> GetInstructorByIdAsync(
            int instructorId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<InstructorDetailsDto>> GetInstructorByPersonIdAsync(
            int personId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<List<SectionDetailsDto>>> GetMySectionsAsync(
            int instructorId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<List<StudentDetailsDto>>> GetMySectionStudentsAsync(
            int instructorId,
            int sectionId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<InstructorDetailsDto>> CreateInstructorAsync(
            InstructorCreateDto request,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<InstructorDetailsDto>> UpdateInstructorAsync(
            int instructorId,
            InstructorUpdateDto request,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<InstructorDetailsDto>> DeleteInstructorAsync(
            int instructorId, 
            CancellationToken cancellationToken = default);
    }
}