using TAUPortal.Dtos.Assignment;

namespace TAUPortal.Interfaces
{
    public interface IAssessmentService
    {
        Task<List<AssessmentDetailsDto>> GetAssessmentsAsync();

        Task<AssessmentDetailsDto?> GetAssessmentDetailsAsync(int assessmentId);

        Task<List<AssessmentDetailsDto>> GetAssessmentsBySectionIdAsync(int sectionId);

        Task<AssessmentDetailsDto?> CreateAssessmentAsync(AssessmentCreateDto request);

        Task<AssessmentDetailsDto?> UpdateAssessmentAsync(int assessmentId, AssessmentUpdateDto request);

        Task<bool> DeleteAssessmentAsync(int assessmentId);


    }
}
