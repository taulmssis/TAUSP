using TAUPortal.Dtos.Assignment;
using TAUPortal.Dtos.Assignment;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IAssignmentService
    {
        Task<List<AssignmentDetailsDto>> GetAssignmentsAsync();

        Task<AssignmentDetailsDto?> GetAssignmentByIdAsync(int assignmentId);

        Task<AssignmentDetailsDto?> CreateAssignmentAsync(
            AssignmentCreateDto request);

        Task<AssignmentDetailsDto?> UpdateAssignmentAsync(
            int assignmentId,
            AssignmentUpdateDto request);

        Task<ServiceResult<AssignmentDetailsDto>> DeleteAssignmentAsync(
            int assignmentId);
    }
}