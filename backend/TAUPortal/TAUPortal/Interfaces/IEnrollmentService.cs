using TAUPortal.Dtos.Enrollment;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IEnrollmentService
    {
        Task<ServiceResult<List<EnrollmentDto>>> GetEnrollmentsAsync(
            int page, int pageSize, CancellationToken cancellationToken = default);

        Task<ServiceResult<List<EnrollmentDto>>> GetEnrollmentsBySectionAsync(
            int sectionId, CallerContext caller, CancellationToken cancellationToken = default);

        Task<ServiceResult<List<EnrollmentDto>>> GetEnrollmentsByStudentAsync(
            int studentId, CallerContext caller, CancellationToken cancellationToken = default);

        Task<ServiceResult<EnrollmentDto>> GetEnrollmentByIdAsync(
            int id, CallerContext caller, CancellationToken cancellationToken = default);

        Task<ServiceResult<List<SectionAvailabilityDto>>> GetAvailableSectionsForSelfAsync(
            CallerContext caller, int semesterId, CancellationToken cancellationToken = default);

        Task<ServiceResult<EnrollmentDto>> CreateEnrollmentForSelfAsync(
            CallerContext caller, EnrollmentCreateDto request, CancellationToken cancellationToken = default);

        Task<ServiceResult<EnrollmentDto>> WithdrawEnrollmentForSelfAsync(
            CallerContext caller, int enrollmentId, CancellationToken cancellationToken = default);

        // --- Department Head registration approval ---

        Task<ServiceResult<EnrollmentDto>> AcceptRegistrationAsync(
            CallerContext caller, int enrollmentId, CancellationToken cancellationToken = default);

        Task<ServiceResult<EnrollmentDto>> DeclineRegistrationAsync(
            CallerContext caller, int enrollmentId, CancellationToken cancellationToken = default);

        Task<ServiceResult<EnrollmentDto>> CancelAcceptanceAsync(
            CallerContext caller, int enrollmentId, CancellationToken cancellationToken = default);

        Task<ServiceResult<AcceptAllResultDto>> AcceptAllForSectionAsync(
            CallerContext caller, int sectionId, CancellationToken cancellationToken = default);


        Task<ServiceResult<EnrollmentDto>> AcceptWithdrawalAsync(
            CallerContext caller, int enrollmentId, CancellationToken cancellationToken = default);

        Task<ServiceResult<EnrollmentDto>> DeclineWithdrawalAsync(
            CallerContext caller, int enrollmentId, CancellationToken cancellationToken = default);
    }
}