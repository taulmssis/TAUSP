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

        // Read-only lookup of a recorded final letter grade. Unlike SubmitLetterGradeAsync,
        // this also allows the student who owns the enrollment to read their own grade -
        // section staff/Admin can still call it for anyone in their section.
        Task<ServiceResult<SectionGradeDetailsDto>> GetSectionGradeAsync(
            int enrollmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default);
    }
}
