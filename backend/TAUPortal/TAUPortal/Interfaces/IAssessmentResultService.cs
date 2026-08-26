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

        // Returns results scoped by enrollment instead of by assessment. Section staff/Admin
        // may call this for any enrollment in a section they teach; a Student caller may only
        // ever get their own enrollment's results back (enforced in the implementation).
        Task<ServiceResult<List<AssessmentResultDetailsDto>>> GetForEnrollmentAsync(
            int enrollmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default);
    }
}
