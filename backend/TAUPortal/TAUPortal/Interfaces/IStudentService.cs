using TAUPortal.Dtos;

namespace TAUPortal.Interfaces // Interface for Student Service
{
    public interface IStudentService
    {
        Task<StudentDetailsDto?> GetStudentDetailsAsync(int studentId);
    }
}
