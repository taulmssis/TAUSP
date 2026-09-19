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
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public AnnouncementService(
            TAUPortalDbContext context,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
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
            // Was projecting straight through the bare ProjectToDto, which never sets
            // AuthorName/ScopeLabel (they only default to null/"Unknown") - this is the
            // staff-facing list (instructors/dept heads/admins, GET /api/announcements),
            // so it needs the same enrichment GetAnnouncementsForStudentAsync already
            // does below, via the same ToEnrichedDto/BuildAuthorLabel/BuildScopeLabel
            // helpers - just without the per-student IsRead lookup, which doesn't apply
            // to a non-student caller.
            var announcements = await _context.Announcements
                .AsNoTracking()
                .Include(a => a.User).ThenInclude(u => u.Person)
                .Include(a => a.User).ThenInclude(u => u.Role)
                .Include(a => a.Department)
                .Include(a => a.Section).ThenInclude(s => s.Course)
                .OrderByDescending(a => a.CreatedAt)
                .ToListAsync(cancellationToken);

            var result = announcements
                .Select(a => ToEnrichedDto(a, isRead: false))
                .ToList();

            return new ServiceResult<List<AnnouncementDetailsDto>>
            {
                Success = true,
                Data = result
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
                return Fail<AnnouncementDetailsDto>(ErrorType.NotFound, "Announcement not found.");
            }

            return new ServiceResult<AnnouncementDetailsDto>
            {
                Success = true,
                Data = announcement
            };
        }

        public async Task<ServiceResult<List<AnnouncementDetailsDto>>> GetAnnouncementsForStudentAsync(
            int studentId,
            CancellationToken cancellationToken = default)
        {
            var student = await _context.Students
                .AsNoTracking()
                .Where(s => s.ID == studentId)
                .Select(s => new { s.DepartmentID })
                .FirstOrDefaultAsync(cancellationToken);

            if (student == null)
                return Fail<List<AnnouncementDetailsDto>>(ErrorType.NotFound, "Student not found.");

            var enrolledSectionIds = await _context.Enrollments
                .Where(e => e.StudentID == studentId && e.Status == EnrollmentStatus.Enrolled)
                .Select(e => e.SectionID)
                .ToListAsync(cancellationToken);

            var announcements = await _context.Announcements
                .AsNoTracking()
                .Include(a => a.User).ThenInclude(u => u.Person)
                .Include(a => a.User).ThenInclude(u => u.Role)
                .Include(a => a.Department)
                .Include(a => a.Section).ThenInclude(s => s.Course)
                .Where(a =>
                    a.AudienceScope == AnnouncementScope.All ||
                    (a.AudienceScope == AnnouncementScope.Department && a.DepartmentID == student.DepartmentID) ||
                    (a.AudienceScope == AnnouncementScope.Section && a.SectionID != null && enrolledSectionIds.Contains(a.SectionID.Value)))
                .OrderByDescending(a => a.CreatedAt)
                .ToListAsync(cancellationToken);

            var readAnnouncementIds = (await _context.AnnouncementReads
                .AsNoTracking()
                .Where(r => r.StudentID == studentId)
                .Select(r => r.AnnouncementID)
                .ToListAsync(cancellationToken))
                .ToHashSet();

            var result = announcements
                .Select(a => ToEnrichedDto(a, readAnnouncementIds.Contains(a.ID)))
                .ToList();

            return new ServiceResult<List<AnnouncementDetailsDto>>
            {
                Success = true,
                Data = result
            };
        }
        public async Task<ServiceResult<AnnouncementDetailsDto>> MarkAnnouncementReadForStudentAsync(
            int announcementId,
            int studentId,
            CancellationToken cancellationToken = default)
        {
            var announcement = await _context.Announcements
                .AsNoTracking()
                .Include(a => a.User).ThenInclude(u => u.Person)
                .Include(a => a.User).ThenInclude(u => u.Role)
                .Include(a => a.Department)
                .Include(a => a.Section).ThenInclude(s => s.Course)
                .FirstOrDefaultAsync(a => a.ID == announcementId, cancellationToken);

            if (announcement == null)
                return Fail<AnnouncementDetailsDto>(ErrorType.NotFound, "Announcement not found.");

            var alreadyRead = await _context.AnnouncementReads
                .AnyAsync(r => r.AnnouncementID == announcementId && r.StudentID == studentId, cancellationToken);

            if (!alreadyRead)
            {
                _context.AnnouncementReads.Add(new AnnouncementRead
                {
                    AnnouncementID = announcementId,
                    StudentID = studentId,
                    ReadAt = DateTime.UtcNow
                });

                try
                {
                    await _context.SaveChangesAsync(cancellationToken);
                }
                catch (DbUpdateException)
                {}
            }

            return new ServiceResult<AnnouncementDetailsDto>
            {
                Success = true,
                Data = ToEnrichedDto(announcement, isRead: true)
            };
        }

        // ------------------------------------------------------------------
        // Staff (Instructor / DepartmentHead) feed + read tracking.
        //
        // Mirrors GetAnnouncementsForStudentAsync / MarkAnnouncementReadForStudentAsync,
        // but keyed by PersonID. The existing staff list (GET /api/announcements) is a
        // management view that returns EVERY announcement in the university, which is
        // wrong for a notification bell - this feed is scoped to what the caller would
        // actually be notified about:
        //   - University-wide announcements (AnnouncementScope.All)
        //   - Department announcements for the caller's own department and, for a
        //     DepartmentHead, the department they head
        //   - Section announcements for sections the caller is staffed on
        // Announcements the caller wrote themselves are still returned (so they show on
        // the Notifications page) but always come back IsRead = true, so they never
        // light up their own bell.
        // ------------------------------------------------------------------
        public async Task<ServiceResult<List<AnnouncementDetailsDto>>> GetAnnouncementsForStaffAsync(
            int personId,
            CancellationToken cancellationToken = default)
        {
            var visible = await BuildStaffVisibleQueryAsync(personId, cancellationToken);

            var announcements = await visible
                .Include(a => a.User).ThenInclude(u => u.Person)
                .Include(a => a.User).ThenInclude(u => u.Role)
                .Include(a => a.Department)
                .Include(a => a.Section).ThenInclude(s => s.Course)
                .OrderByDescending(a => a.CreatedAt)
                .ToListAsync(cancellationToken);

            var readAnnouncementIds = (await _context.StaffAnnouncementReads
                .AsNoTracking()
                .Where(r => r.PersonID == personId)
                .Select(r => r.AnnouncementID)
                .ToListAsync(cancellationToken))
                .ToHashSet();

            var result = announcements
                .Select(a => ToEnrichedDto(
                    a,
                    isRead: readAnnouncementIds.Contains(a.ID) || a.User.PersonID == personId))
                .ToList();

            return new ServiceResult<List<AnnouncementDetailsDto>>
            {
                Success = true,
                Data = result
            };
        }

        public async Task<ServiceResult<AnnouncementDetailsDto>> MarkAnnouncementReadForStaffAsync(
            int announcementId,
            int personId,
            CancellationToken cancellationToken = default)
        {
            var announcement = await _context.Announcements
                .AsNoTracking()
                .Include(a => a.User).ThenInclude(u => u.Person)
                .Include(a => a.User).ThenInclude(u => u.Role)
                .Include(a => a.Department)
                .Include(a => a.Section).ThenInclude(s => s.Course)
                .FirstOrDefaultAsync(a => a.ID == announcementId, cancellationToken);

            if (announcement == null)
                return Fail<AnnouncementDetailsDto>(ErrorType.NotFound, "Announcement not found.");

            var alreadyRead = await _context.StaffAnnouncementReads
                .AnyAsync(r => r.AnnouncementID == announcementId && r.PersonID == personId, cancellationToken);

            if (!alreadyRead)
            {
                _context.StaffAnnouncementReads.Add(new StaffAnnouncementRead
                {
                    AnnouncementID = announcementId,
                    PersonID = personId,
                    ReadAt = DateTime.UtcNow
                });

                try
                {
                    await _context.SaveChangesAsync(cancellationToken);
                }
                catch (DbUpdateException)
                {
                    // Lost a race with a concurrent "mark read" for the same pair - the unique
                    // (AnnouncementID, PersonID) index already guarantees exactly one row, and
                    // the end state (read) is what the caller asked for, so this is not an error.
                }
            }

            return new ServiceResult<AnnouncementDetailsDto>
            {
                Success = true,
                Data = ToEnrichedDto(announcement, isRead: true)
            };
        }

        public async Task<ServiceResult<int>> MarkAllAnnouncementsReadForStaffAsync(
            int personId,
            CancellationToken cancellationToken = default)
        {
            var visible = await BuildStaffVisibleQueryAsync(personId, cancellationToken);
            var visibleIds = await visible.Select(a => a.ID).ToListAsync(cancellationToken);

            var marked = 0;

            // Two attempts: a single concurrent single-item "mark read" can collide with the
            // batch on the unique index and fail the whole SaveChanges - on the retry the
            // already-read set is re-queried, so that row is simply skipped.
            for (var attempt = 0; attempt < 2; attempt++)
            {
                var alreadyRead = (await _context.StaffAnnouncementReads
                    .AsNoTracking()
                    .Where(r => r.PersonID == personId && visibleIds.Contains(r.AnnouncementID))
                    .Select(r => r.AnnouncementID)
                    .ToListAsync(cancellationToken))
                    .ToHashSet();

                var toMark = visibleIds.Where(id => !alreadyRead.Contains(id)).ToList();
                if (toMark.Count == 0)
                    break;

                var now = DateTime.UtcNow;
                _context.StaffAnnouncementReads.AddRange(toMark.Select(id => new StaffAnnouncementRead
                {
                    AnnouncementID = id,
                    PersonID = personId,
                    ReadAt = now
                }));

                try
                {
                    await _context.SaveChangesAsync(cancellationToken);
                    marked = toMark.Count;
                    break;
                }
                catch (DbUpdateException)
                {
                    _context.ChangeTracker.Clear();
                }
            }

            return new ServiceResult<int>
            {
                Success = true,
                Data = marked
            };
        }

        // Announcements a staff member is a recipient of (see the block comment above).
        // Returned un-included so callers can add exactly the Include chain they need.
        private async Task<IQueryable<Announcement>> BuildStaffVisibleQueryAsync(
            int personId,
            CancellationToken cancellationToken)
        {
            // Own department (Instructor row) plus any department this person heads.
            var departmentIds = await _context.Instructors
                .AsNoTracking()
                .Where(i => i.PersonID == personId)
                .Select(i => i.DepartmentID)
                .Union(_context.Departments
                    .AsNoTracking()
                    .Where(d => d.DepartmentHead != null && d.DepartmentHead.PersonID == personId)
                    .Select(d => d.ID))
                .ToListAsync(cancellationToken);

            var sectionIds = await _context.SectionStaff
                .AsNoTracking()
                .Where(ss => ss.PersonID == personId)
                .Select(ss => ss.SectionID)
                .Distinct()
                .ToListAsync(cancellationToken);

            return _context.Announcements
                .AsNoTracking()
                .Where(a =>
                    a.AudienceScope == AnnouncementScope.All ||
                    (a.AudienceScope == AnnouncementScope.Department &&
                        a.DepartmentID != null && departmentIds.Contains(a.DepartmentID.Value)) ||
                    (a.AudienceScope == AnnouncementScope.Section &&
                        a.SectionID != null && sectionIds.Contains(a.SectionID.Value)));
        }

        private static AnnouncementDetailsDto ToEnrichedDto(Announcement a, bool isRead)
        {
            return new AnnouncementDetailsDto(
                a.ID,
                a.Title,
                a.Content,
                a.AudienceScope,
                a.SectionID,
                a.DepartmentID,
                a.CreatedAt,
                a.UserID,
                AuthorName: BuildAuthorLabel(a),
                ScopeLabel: BuildScopeLabel(a),
                IsRead: isRead
            );
        }
        private static string BuildAuthorLabel(Announcement a)
        {
            var role = a.User.Role?.RoleName;

            if (role == RoleType.Admin)
                return "Administration";

            if (role == RoleType.DepartmentHead)
            {
                var deptName = a.Department?.DepartmentName;
                return deptName != null ? $"{deptName} Department Head" : "Department Head";
            }

            var name = $"{a.User.Person.FirstName} {a.User.Person.LastName}".Trim();

            if (role == RoleType.Instructor)
            {
                    return $"Instructor {name}";
            }

            return name.Length > 0 ? name : "Unknown";
        }

        private static string BuildScopeLabel(Announcement a)
        {
            return a.AudienceScope switch
            {
                AnnouncementScope.All => "University-wide",
                AnnouncementScope.Department => a.Department != null
                    ? $"Department: {a.Department.DepartmentName}"
                    : "Department",
                AnnouncementScope.Section => a.Section != null
                    ? $"Course: {a.Section.Course.CourseCode} (Sec {a.Section.SectionCode})"
                    : "Section",
                _ => "Unknown"
            };
        }

        public async Task<ServiceResult<AnnouncementDetailsDto>> CreateAnnouncementAsync(
            int userId,
            CallerContext caller,
            AnnouncementCreateDto request,
            CancellationToken cancellationToken = default)
        {
            var scopeError = await ValidateScopeAsync(request.AudienceScope, request.SectionID, request.DepartmentID, caller, cancellationToken);
            if (scopeError is not null)
                return Fail<AnnouncementDetailsDto>(scopeError.Value.ErrorType, scopeError.Value.Message);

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
                return Fail<AnnouncementDetailsDto>(ErrorType.Conflict, "Could not create announcement due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.AnnouncementCreated,
                _httpContextAccessor.GetUserId(),
                $"Created AnnouncementID {announcement.ID} ('{announcement.Title}').",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<AnnouncementDetailsDto>
            {
                Success = true,
                Data = ToDto(announcement)
            };
        }

        public async Task<ServiceResult<AnnouncementDetailsDto>> UpdateAnnouncementAsync(
            int id,
            int userId,
            CallerContext caller,
            AnnouncementUpdateDto request,
            CancellationToken cancellationToken = default)
        {
            var announcement = await _context.Announcements
                .FirstOrDefaultAsync(a => a.ID == id, cancellationToken);

            if (announcement == null)
            {
                return Fail<AnnouncementDetailsDto>(ErrorType.NotFound, "Announcement not found.");
            }

            if (announcement.UserID != userId && !caller.IsAdmin)
            {
                return Fail<AnnouncementDetailsDto>(ErrorType.Forbidden, "You are not the creator of this announcement.");
            }

            var scopeError = await ValidateScopeAsync(request.AudienceScope, request.SectionID, request.DepartmentID, caller, cancellationToken);
            if (scopeError is not null)
                return Fail<AnnouncementDetailsDto>(scopeError.Value.ErrorType, scopeError.Value.Message);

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
                return Fail<AnnouncementDetailsDto>(ErrorType.Conflict, "This announcement was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail<AnnouncementDetailsDto>(ErrorType.Conflict, "Could not update announcement due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.AnnouncementUpdated,
                _httpContextAccessor.GetUserId(),
                $"Updated AnnouncementID {announcement.ID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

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
                return Fail<AnnouncementDetailsDto>(ErrorType.NotFound, "Announcement not found.");
            }

            if (announcement.UserID != userId)
            {
                return Fail<AnnouncementDetailsDto>(ErrorType.Forbidden, "You are not the creator of this announcement.");
            }

            var announcementDetails = ToDto(announcement);

            _context.Announcements.Remove(announcement);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<AnnouncementDetailsDto>(ErrorType.Conflict, "Cannot delete this announcement because related records still reference it.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.AnnouncementDeleted,
                _httpContextAccessor.GetUserId(),
                $"Deleted AnnouncementID {id} ('{announcementDetails.Title}').",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<AnnouncementDetailsDto>
            {
                Success = true,
                Data = announcementDetails
            };
        }

        private async Task<(ErrorType ErrorType, string Message)?> ValidateScopeAsync(
            AnnouncementScope scope,
            int? sectionId,
            int? departmentId,
            CallerContext caller,
            CancellationToken cancellationToken)
        {
            switch (scope)
            {
                case AnnouncementScope.All:
                    if (!caller.IsAdmin)
                        return (ErrorType.Forbidden, "Only an administrator may post a university-wide announcement.");
                    return null;

                case AnnouncementScope.Department:
                    if (departmentId is null)
                        return (ErrorType.Validation, "DepartmentID is required for a department-scoped announcement.");
                    if (!caller.IsAdmin && !await AccessGuard.IsDepartmentHeadAsync(_context, caller.PersonId, departmentId.Value, cancellationToken))
                        return (ErrorType.Forbidden, "You do not manage this department.");
                    return null;

                case AnnouncementScope.Section:
                    if (sectionId is null)
                        return (ErrorType.Validation, "SectionID is required for a section-scoped announcement.");
                    if (!caller.IsAdmin && !await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, sectionId.Value, cancellationToken))
                        return (ErrorType.Forbidden, "You are not assigned to this section.");
                    return null;

                default:
                    return (ErrorType.Validation, "Unknown audience scope.");
            }
        }

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };

    }
}
