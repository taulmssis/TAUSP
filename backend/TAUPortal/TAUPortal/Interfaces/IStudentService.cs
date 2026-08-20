using TAUPortal.Dtos.Student;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IStudentService
    {
        Task<ServiceResult<List<StudentDetailsDto>>> GetStudentsAsync(
            CancellationToken cancellationToken = default);

        Task<ServiceResult<StudentDetailsDto>> GetStudentByIdAsync(
            int studentId,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<StudentDetailsDto>> GetStudentByPersonIdAsync(
            int personId,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<StudentDetailsDto>> CreateStudentAsync(
            StudentCreateDto request,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<StudentDetailsDto>> UpdateStudentByIdAsync(
            int studentId,
            StudentUpdateDto request,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<StudentDetailsDto>> DeleteStudentAsync(
            int studentId,
            CancellationToken cancellationToken = default);
    }
}