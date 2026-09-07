// Interfaces/ISubmissionService.cs
using TAUPortal.Dtos.Submission;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface ISubmissionService
    {
        Task<ServiceResult<SubmissionDetailsDto>> SubmitAsync(
            int assignmentId,
            int enrollmentId,
            SubmissionUploadDto dto,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<SubmissionDetailsDto>> GetForStudentAsync(
            int assignmentId,
            int enrollmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<List<SubmissionDetailsDto>>> GetAllForAssignmentAsync(
            int assignmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<FileDownloadResult>> GetSubmissionFileAsync(
            int assignmentId,
            int enrollmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<SubmissionDetailsDto>> DeleteAsync(
            int assignmentId,
            int enrollmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default);
    }
}
