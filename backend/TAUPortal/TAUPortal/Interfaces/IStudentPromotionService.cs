using TAUPortal.Dtos.Student;

namespace TAUPortal.Interfaces
{
    public interface IStudentPromotionService
    {
        Task<StudentPromotionSummaryDto> PromoteStudentsAsync(CancellationToken cancellationToken = default);
    }
}