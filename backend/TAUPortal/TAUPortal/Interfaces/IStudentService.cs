using TAUPortal.Dtos.Student;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces // Interface for Student Service
{
    public interface IStudentService
    {
        Task<List<StudentDetailsDto>> GetStudentsAsync();
        Task<StudentDetailsDto?> GetStudentByIdAsync(int studentId);
        Task<StudentDetailsDto?> GetStudentByPersonIdAsync(int personId);
        Task<StudentDetailsDto?> CreateStudentAsync(StudentCreateDto request);
        Task<StudentDetailsDto?> UpdateStudentByIdAsync(int studentId, StudentUpdateDto request);
        Task <ServiceResult<StudentDetailsDto>> DeleteStudentAsync(int studentId);


    }
}
