using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TAUPortal.Dtos.Announcement;
using TAUPortal.Interfaces;

namespace TAUPortal.Controllers
{
    [Route("api/announcements")]
    [ApiController]
    [Authorize]
    public class AnnouncementController : ControllerBase
    {
        private readonly IAnnouncementService _announcementService;

        public AnnouncementController(
            IAnnouncementService announcementService)
        {
            _announcementService = announcementService;
        }

        // GET: api/announcements
        [HttpGet]
        public async Task<ActionResult<List<AnnouncementDetailsDto>>>
            GetAnnouncements()
        {
            var announcements =
                await _announcementService.GetAnnouncementsAsync();

            return Ok(announcements);
        }

        // GET: api/announcements/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<AnnouncementDetailsDto>>
            GetAnnouncementById(int id)
        {
            var announcement =
                await _announcementService.GetAnnouncementByIdAsync(id);

            if (announcement == null)
                return NotFound("Announcement not found.");

            return Ok(announcement);
        }

        // POST: api/announcements
        [HttpPost("create")]
        public async Task<ActionResult<AnnouncementDetailsDto>>
            CreateAnnouncement(AnnouncementCreateDto request)
        {
            var userIdClaim = User.FindFirst("UserID")?.Value;

            if (userIdClaim == null ||
                !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized();
            }

            var announcement =
                await _announcementService
                    .CreateAnnouncementAsync(userId, request);

            return Ok(announcement);
        }

        // PUT: api/announcements/{id}
        [HttpPut("{id}/update")]
        public async Task<ActionResult<AnnouncementDetailsDto>>
            UpdateAnnouncement(
                int id,
                AnnouncementUpdateDto request)
        {
            var userIdClaim = User.FindFirst("UserID")?.Value;

            if (userIdClaim == null ||
                !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized();
            }

            var announcement =
                await _announcementService
                    .UpdateAnnouncementAsync(id, userId, request);

            if (announcement == null)
                return NotFound(
                    "Announcement not found or you are not the creator.");

            return Ok(announcement);
        }

        // DELETE: api/announcements/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAnnouncement(int id)
        {
            var userIdClaim = User.FindFirst("UserID")?.Value;

            if (userIdClaim == null ||
                !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized();
            }

            var deleted =
                await _announcementService
                    .DeleteAnnouncementAsync(id, userId);

            if (!deleted)
                return NotFound(
                    "Announcement not found or you are not the creator.");

            return NoContent();
        }
    }
}