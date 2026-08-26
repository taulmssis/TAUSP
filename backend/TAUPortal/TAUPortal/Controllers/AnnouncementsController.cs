using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using TAUPortal.Dtos.Announcement;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;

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
        // This is the management/list view for staff, not the student-facing feed - students
        // use GET /api/students/me/announcements, which is scoped to their own department/sections.
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpGet]
        public async Task<IActionResult> GetAnnouncements(CancellationToken cancellationToken)
        {
            var result = await _announcementService.GetAnnouncementsAsync(cancellationToken);

            return Ok(result.Data);
        }

        // GET: api/announcements/{id}
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetAnnouncementById(int id, CancellationToken cancellationToken)
        {
            var result = await _announcementService.GetAnnouncementByIdAsync(id, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // POST: api/announcements
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpPost]
        public async Task<IActionResult> CreateAnnouncement(
            AnnouncementCreateDto request,
            CancellationToken cancellationToken)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            if (userIdClaim == null ||
                !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized();
            }

            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _announcementService
                .CreateAnnouncementAsync(userId, caller, request, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // PUT: api/announcements/{id}
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateAnnouncement(
            int id,
            AnnouncementUpdateDto request,
            CancellationToken cancellationToken)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            if (userIdClaim == null ||
                !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized();
            }

            var caller = this.GetCaller();
            if (caller == null)
                return Unauthorized();

            var result = await _announcementService
                .UpdateAnnouncementAsync(id, userId, caller, request, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return Ok(result.Data);
        }

        // DELETE: api/announcements/{id}
        [Authorize(Roles = "Instructor, DepartmentHead, Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAnnouncement(int id, CancellationToken cancellationToken)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            if (userIdClaim == null ||
                !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized();
            }

            var result = await _announcementService
                .DeleteAnnouncementAsync(id, userId, cancellationToken);

            if (!result.Success)
                return this.ToActionResult(result);

            return NoContent();
        }
    }
}
