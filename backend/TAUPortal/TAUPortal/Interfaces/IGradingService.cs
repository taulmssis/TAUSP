using TAUPortal.Dtos.Grading;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IGradingService
    {
        Task<ServiceResult<FinalGradeReferenceDto>> GetFinalReferenceAsync(int enrollmentId);
        Task<ServiceResult<SectionGradeDetailsDto>> SubmitLetterGradeAsync(int enrollmentId, SectionGradeUpsertDto dto);
    }
}