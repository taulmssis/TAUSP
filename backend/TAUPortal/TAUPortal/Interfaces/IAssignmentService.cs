using TAUPortal.Dtos.Assignment;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IAssignmentService
    {
        Task<List<AssignmentDetailsDto>> GetAssignmentsAsync(CancellationToken cancellationToken = default);

        Task<ServiceResult<AssignmentDetailsDto>> GetAssignmentByIdAsync(
            int assignmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<AssignmentDetailsDto>> CreateAssignmentAsync(
            AssignmentCreateDto request,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<AssignmentDetailsDto>> UpdateAssignmentAsync(
            int assignmentId,
            AssignmentUpdateDto request,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<AssignmentDetailsDto>> DeleteAssignmentAsync(
            int assignmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<AssignmentMaterialDto>> UploadMaterialAsync(
            int assignmentId,
            AssignmentMaterialUploadDto request,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<AssignmentMaterialDto>> DeleteMaterialAsync(
            int assignmentId,
            int materialId,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<FileDownloadResult>> GetMaterialFileAsync(
            int assignmentId,
            int materialId,
            CallerContext caller,
            CancellationToken cancellationToken = default);
    }
}
