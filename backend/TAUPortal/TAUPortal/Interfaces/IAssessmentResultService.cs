using TAUPortal.Dtos.Grading;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IAssessmentResultService
    {
        Task<ServiceResult<AssessmentResultDetailsDto>> UpsertAsync(
            int assessmentId,
            AssessmentResultUpsertDto dto,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<List<AssessmentResultDetailsDto>>> GetForAssessmentAsync(
            int assessmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default);
    }
}
