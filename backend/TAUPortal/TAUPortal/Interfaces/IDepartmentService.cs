using TAUPortal.Dtos.Department;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IDepartmentService
    {
        Task<List<DepartmentDetailsDto>> GetDepartmentsAsync(CancellationToken cancellationToken = default);
        Task<ServiceResult<DepartmentDetailsDto>> GetDepartmentByIdAsync(int departmentId, CancellationToken cancellationToken = default);
        Task<ServiceResult<DepartmentDetailsDto>> CreateDepartmentAsync(DepartmentCreateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<DepartmentDetailsDto>> UpdateDepartmentByIdAsync(int departmentId, DepartmentUpdateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<DepartmentDetailsDto>> DeleteDepartmentAsync(int departmentId, CancellationToken cancellationToken = default);
    }
}
