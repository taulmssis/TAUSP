// Interfaces/ISubmissionService.cs
using TAUPortal.Dtos.Submission;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface ISubmissionService
    {
        Task<ServiceResult<SubmissionDetailsDto>> SubmitAsync(int assignmentId, int enrollmentId, SubmissionUploadDto dto);
        Task<ServiceResult<SubmissionDetailsDto>> GetForStudentAsync(int assignmentId, int enrollmentId);
        Task<ServiceResult<List<SubmissionDetailsDto>>> GetAllForAssignmentAsync(int assignmentId);
    }
}