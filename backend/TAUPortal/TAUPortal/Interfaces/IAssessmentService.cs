using TAUPortal.Dtos.Assignment;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IAssessmentService
    {
        Task<List<AssessmentDetailsDto>> GetAssessmentsAsync(CancellationToken cancellationToken = default);
        Task<ServiceResult<AssessmentDetailsDto>> GetAssessmentDetailsAsync(int assessmentId, CancellationToken cancellationToken = default);
        Task<ServiceResult<List<AssessmentDetailsDto>>> GetAssessmentsBySectionIdAsync(int sectionId, CallerContext caller, CancellationToken cancellationToken = default);
        Task<ServiceResult<AssessmentDetailsDto>> CreateAssessmentAsync(AssessmentCreateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<AssessmentDetailsDto>> UpdateAssessmentAsync(int assessmentId, AssessmentUpdateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<AssessmentDetailsDto>> DeleteAssessmentAsync(int assessmentId, CancellationToken cancellationToken = default);
    }
}
