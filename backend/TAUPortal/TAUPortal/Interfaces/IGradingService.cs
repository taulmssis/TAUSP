using TAUPortal.Dtos.Grading;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IGradingService
    {
        Task<ServiceResult<FinalGradeReferenceDto>> GetFinalReferenceAsync(
            int enrollmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<SectionGradeDetailsDto>> SubmitLetterGradeAsync(
            int enrollmentId,
            SectionGradeUpsertDto dto,
            CallerContext caller,
            CancellationToken cancellationToken = default);
    }
}
