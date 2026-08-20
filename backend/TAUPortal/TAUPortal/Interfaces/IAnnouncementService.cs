using TAUPortal.Dtos.Announcement;

namespace TAUPortal.Interfaces
{
    public interface IAnnouncementService
    {
        Task<List<AnnouncementDetailsDto>> GetAnnouncementsAsync();

        Task<AnnouncementDetailsDto?> GetAnnouncementByIdAsync(int id);

        Task<AnnouncementDetailsDto?> CreateAnnouncementAsync(
            int userId,
            AnnouncementCreateDto request);

        Task<AnnouncementDetailsDto?> UpdateAnnouncementAsync(
            int id,
            int userId,
            AnnouncementUpdateDto request);

        Task<bool> DeleteAnnouncementAsync(
            int id,
            int userId);
    }
}