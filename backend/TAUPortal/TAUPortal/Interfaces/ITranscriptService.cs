using TAUPortal.Dtos.Transcript;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface ITranscriptService
    {
        Task<ServiceResult<TranscriptDto>> GetTranscriptAsync(
            int studentId,
            CallerContext caller,
            CancellationToken cancellationToken = default);

        /// <summary>
        /// Recomputes and persists this student's GPARecord rows and CurrentCGPA from
        /// their current Complete enrollments/grades. Called after a grade changes so
        /// the denormalized figures never drift from the source of truth.
        /// </summary>
        Task RecomputeGpaAsync(int studentId, CancellationToken cancellationToken = default);
    }
}
