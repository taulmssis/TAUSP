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
            AnnouncementCreateDto request,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<AnnouncementDetailsDto>> UpdateAnnouncementAsync(
            int id,
            int userId,
            AnnouncementUpdateDto request,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<AnnouncementDetailsDto>> DeleteAnnouncementAsync(
            int id,
            int userId,
            CancellationToken cancellationToken = default);
    }
}
