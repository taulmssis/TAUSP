using TAUPortal.Dtos.Announcement;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IAnnouncementService
    {
        Task<ServiceResult<List<AnnouncementDetailsDto>>> GetAnnouncementsAsync(
            CancellationToken cancellationToken = default);

        Task<ServiceResult<AnnouncementDetailsDto>> GetAnnouncementByIdAsync(
            int id,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<List<AnnouncementDetailsDto>>> GetAnnouncementsForStudentAsync(
            int studentId,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<AnnouncementDetailsDto>> CreateAnnouncementAsync(
            int userId,
            CallerContext caller,
            AnnouncementCreateDto request,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<AnnouncementDetailsDto>> UpdateAnnouncementAsync(
            int id,
            int userId,
            CallerContext caller,
            AnnouncementUpdateDto request,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<AnnouncementDetailsDto>> DeleteAnnouncementAsync(
            int id,
            int userId,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<AnnouncementDetailsDto>> MarkAnnouncementReadForStudentAsync(
            int announcementId,
            int studentId,
            CancellationToken cancellationToken = default);

        // Staff (Instructor / DepartmentHead) equivalents of the two student methods
        // above, keyed by PersonID (what CallerContext carries) instead of StudentID.
        Task<ServiceResult<List<AnnouncementDetailsDto>>> GetAnnouncementsForStaffAsync(
            int personId,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<AnnouncementDetailsDto>> MarkAnnouncementReadForStaffAsync(
            int announcementId,
            int personId,
            CancellationToken cancellationToken = default);

        // Returns how many announcements were newly marked read by this call.
        Task<ServiceResult<int>> MarkAllAnnouncementsReadForStaffAsync(
            int personId,
            CancellationToken cancellationToken = default);
    }
}
