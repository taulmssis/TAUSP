using TAUPortal.Dtos.Department;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IDepartmentService
    {
        Task<List<DepartmentDetailsDto>> GetDepartmentsAsync();

        Task<DepartmentDetailsDto?> GetDepartmentByIdAsync(
            int departmentId);

        Task<DepartmentDetailsDto?> CreateDepartmentAsync(
            DepartmentCreateDto request);

        Task<DepartmentDetailsDto?> UpdateDepartmentByIdAsync(
            int departmentId,
            DepartmentUpdateDto request);

        Task<ServiceResult<DepartmentDetailsDto>> DeleteDepartmentAsync(
            int departmentId);
    }
}