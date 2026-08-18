using TAUPortal.Dtos.Submission;

namespace TAUPortal.Interfaces
{
    public interface ISubmissionService
    {
        Task<SubmissionDetailsDto> SubmitAsync(int assignmentId, int enrollmentId, SubmissionUploadDto dto);
        Task<SubmissionDetailsDto?> GetForStudentAsync(int assignmentId, int enrollmentId);
        Task<List<SubmissionDetailsDto>> GetAllForAssignmentAsync(int assignmentId);
    }
}