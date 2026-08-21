using TAUPortal.Dtos.Enrollment;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IEnrollmentService
    {
        Task<ServiceResult<List<EnrollmentDto>>> GetEnrollmentsAsync(
            int page, int pageSize, CancellationToken cancellationToken = default);

        Task<ServiceResult<List<EnrollmentDto>>> GetEnrollmentsBySectionAsync(
            int sectionId, CancellationToken cancellationToken = default);

        Task<ServiceResult<List<EnrollmentDto>>> GetEnrollmentsByStudentAsync(
            int studentId, CancellationToken cancellationToken = default);

        Task<ServiceResult<EnrollmentDto>> GetEnrollmentByIdAsync(
            int id, CancellationToken cancellationToken = default);

        Task<ServiceResult<EnrollmentDto>> CreateEnrollmentForSelfAsync(
            int callerPersonId, EnrollmentCreateDto request, CancellationToken cancellationToken = default);

        Task<ServiceResult<EnrollmentDto>> WithdrawEnrollmentForSelfAsync(
            int callerPersonId, int enrollmentId, CancellationToken cancellationToken = default);
    }
}