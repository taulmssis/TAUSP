using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Announcement;
using TAUPortal.Interfaces;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class AnnouncementService : IAnnouncementService
    {
        private readonly TAUPortalDbContext _context;

        public AnnouncementService(TAUPortalDbContext context)
        {
            _context = context;
        }

        public async Task<List<AnnouncementDetailsDto>> GetAnnouncementsAsync()
        {
            return await _context.Announcements
                .AsNoTracking()
                .Select(a => new AnnouncementDetailsDto(
                    a.ID,
                    a.Title,
                    a.Content,
                    a.AudienceScope.ToString(),
                    a.SectionID,
                    a.DepartmentID,
                    a.CreatedAt,
                    a.UserID
                ))
                .ToListAsync();
        }

        public async Task<AnnouncementDetailsDto?> GetAnnouncementByIdAsync(int id)
        {
            return await _context.Announcements
                .AsNoTracking()
                .Where(a => a.ID == id)
                .Select(a => new AnnouncementDetailsDto(
                    a.ID,
                    a.Title,
                    a.Content,
                    a.AudienceScope.ToString(),
                    a.SectionID,
                    a.DepartmentID,
                    a.CreatedAt,
                    a.UserID
                ))
                .FirstOrDefaultAsync();
        }

        public async Task<AnnouncementDetailsDto?> CreateAnnouncementAsync(
            int userId,
            AnnouncementCreateDto request)
        {
            var announcement = new Announcement
            {
                UserID = userId,
                Title = request.Title,
                Content = request.Content,
                AudienceScope = request.AudienceScope,
                SectionID = request.SectionID,
                DepartmentID = request.DepartmentID
            };

            _context.Announcements.Add(announcement);

            await _context.SaveChangesAsync();

            return new AnnouncementDetailsDto(
                announcement.ID,
                announcement.Title,
                announcement.Content,
                announcement.AudienceScope.ToString(),
                announcement.SectionID,
                announcement.DepartmentID,
                announcement.CreatedAt,
                announcement.UserID
            );
        }

        public async Task<AnnouncementDetailsDto?> UpdateAnnouncementAsync(
            int id,
            int userId,
            AnnouncementUpdateDto request)
        {
            var announcement = await _context.Announcements
                .FirstOrDefaultAsync(a => a.ID == id);

            if (announcement == null)
                return null;

            if (announcement.UserID != userId)
                return null;

            announcement.Title = request.Title;
            announcement.Content = request.Content;
            announcement.AudienceScope = request.AudienceScope;
            announcement.SectionID = request.SectionID;
            announcement.DepartmentID = request.DepartmentID;

            await _context.SaveChangesAsync();

            return new AnnouncementDetailsDto(
                announcement.ID,
                announcement.Title,
                announcement.Content,
                announcement.AudienceScope.ToString(),
                announcement.SectionID,
                announcement.DepartmentID,
                announcement.CreatedAt,
                announcement.UserID
            );
        }

        public async Task<bool> DeleteAnnouncementAsync(
            int id,
            int userId)
        {
            var announcement = await _context.Announcements
                .FirstOrDefaultAsync(a => a.ID == id);

            if (announcement == null)
                return false;

            if (announcement.UserID != userId)
                return false;

            _context.Announcements.Remove(announcement);

            await _context.SaveChangesAsync();

            return true;
        }
    }
}