using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Announcement;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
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

        private static readonly Expression<Func<Announcement, AnnouncementDetailsDto>> ProjectToDto =
            a => new AnnouncementDetailsDto(
                a.ID,
                a.Title,
                a.Content,
                a.AudienceScope,
                a.SectionID,
                a.DepartmentID,
                a.CreatedAt,
                a.UserID
            );

        private static readonly Func<Announcement, AnnouncementDetailsDto> ToDto =
            ProjectToDto.Compile();

        public async Task<ServiceResult<List<AnnouncementDetailsDto>>> GetAnnouncementsAsync(
            CancellationToken cancellationToken = default)
        {
            var announcements = await _context.Announcements
                .AsNoTracking()
                .Select(ProjectToDto)
                .ToListAsync(cancellationToken);

            return new ServiceResult<List<AnnouncementDetailsDto>>
            {
                Success = true,
                Data = announcements
            };
        }

        public async Task<ServiceResult<AnnouncementDetailsDto>> GetAnnouncementByIdAsync(
            int id,
            CancellationToken cancellationToken = default)
        {
            var announcement = await _context.Announcements
                .AsNoTracking()
                .Where(a => a.ID == id)
                .Select(ProjectToDto)
                .FirstOrDefaultAsync(cancellationToken);

            if (announcement == null)
            {
                return new ServiceResult<AnnouncementDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Announcement not found."
                };
            }

            return new ServiceResult<AnnouncementDetailsDto>
            {
                Success = true,
                Data = announcement
            };
        }

        public async Task<ServiceResult<AnnouncementDetailsDto>> CreateAnnouncementAsync(
            int userId,
            AnnouncementCreateDto request,
            CancellationToken cancellationToken = default)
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

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return new ServiceResult<AnnouncementDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "Could not create announcement due to a data conflict."
                };
            }

            return new ServiceResult<AnnouncementDetailsDto>
            {
                Success = true,
                Data = ToDto(announcement)
            };
        }

        public async Task<ServiceResult<AnnouncementDetailsDto>> UpdateAnnouncementAsync(
            int id,
            int userId,
            AnnouncementUpdateDto request,
            CancellationToken cancellationToken = default)
        {
            var announcement = await _context.Announcements
                .FirstOrDefaultAsync(a => a.ID == id, cancellationToken);

            if (announcement == null)
            {
                return new ServiceResult<AnnouncementDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Announcement not found."
                };
            }

            if (announcement.UserID != userId)
            {
                return new ServiceResult<AnnouncementDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Forbidden,
                    ErrorMessage = "You are not the creator of this announcement."
                };
            }

            announcement.Title = request.Title;
            announcement.Content = request.Content;
            announcement.AudienceScope = request.AudienceScope;
            announcement.SectionID = request.SectionID;
            announcement.DepartmentID = request.DepartmentID;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return new ServiceResult<AnnouncementDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage =
                        "This announcement was modified by someone else. Please reload and try again."
                };
            }
            catch (DbUpdateException)
            {
                return new ServiceResult<AnnouncementDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "Could not update announcement due to a data conflict."
                };
            }

            return new ServiceResult<AnnouncementDetailsDto>
            {
                Success = true,
                Data = ToDto(announcement)
            };
        }

        public async Task<ServiceResult<AnnouncementDetailsDto>> DeleteAnnouncementAsync(
            int id,
            int userId,
            CancellationToken cancellationToken = default)
        {
            var announcement = await _context.Announcements
                .FirstOrDefaultAsync(a => a.ID == id, cancellationToken);

            if (announcement == null)
            {
                return new ServiceResult<AnnouncementDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Announcement not found."
                };
            }

            if (announcement.UserID != userId)
            {
                return new ServiceResult<AnnouncementDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Forbidden,
                    ErrorMessage = "You are not the creator of this announcement."
                };
            }

            var announcementDetails = ToDto(announcement);

            _context.Announcements.Remove(announcement);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return new ServiceResult<AnnouncementDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage =
                        "Cannot delete this announcement because related records still reference it."
                };
            }

            return new ServiceResult<AnnouncementDetailsDto>
            {
                Success = true,
                Data = announcementDetails
            };
        }
    }
}
