using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Assignment;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class AssignmentService : IAssignmentService
    {
        private readonly TAUPortalDbContext _context;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly IFileStorageService _fileStorageService;

        public AssignmentService(
            TAUPortalDbContext context,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor,
            IFileStorageService fileStorageService)
        {
            _context = context;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
            _fileStorageService = fileStorageService;
        }

        private static AssignmentDetailsDto ToDto(Assignment a) => new(
            a.ID,
            a.ID,
            a.Assessment.SectionID,
            a.Assessment.Title,
            a.Description,
            a.CreatedAt,
            a.Deadline,
            a.AllowLateSubmission,
            a.AllowResubmission,
            a.Materials
                .Select(m => new AssignmentMaterialDto(
                    m.ID,
                    m.Title,
                    $"/api/assignments/{a.ID}/materials/{m.ID}/file",
                    m.UploadedAt))
                .ToList()
        );

        public async Task<List<AssignmentDetailsDto>> GetAssignmentsAsync(CancellationToken cancellationToken = default)
        {
            var assignments = await _context.Assignments
                .AsNoTracking()
                .Include(a => a.Assessment)
                .Include(a => a.Materials)
                .ToListAsync(cancellationToken);

            return assignments.Select(ToDto).ToList();
        }

        public async Task<ServiceResult<AssignmentDetailsDto>> GetAssignmentByIdAsync(
            int assignmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var assignment = await _context.Assignments
                .AsNoTracking()
                .Include(a => a.Assessment)
                .Include(a => a.Materials)
                .FirstOrDefaultAsync(a => a.ID == assignmentId, cancellationToken);

            if (assignment == null)
                return Fail(ErrorType.NotFound, "Assignment not found.");

            // Admin, section staff, or a student enrolled in this assignment's section.
            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, assignment.Assessment.SectionID, cancellationToken) ||
                await AccessGuard.IsEnrolledInSectionAsync(_context, caller.PersonId, assignment.Assessment.SectionID, cancellationToken);

            if (!authorized)
                return Fail(ErrorType.Forbidden, "You do not have access to this assignment.");

            return new ServiceResult<AssignmentDetailsDto> { Success = true, Data = ToDto(assignment) };
        }

        public async Task<ServiceResult<AssignmentDetailsDto>> CreateAssignmentAsync(
            AssignmentCreateDto request,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var assessment = await _context.Assessments
                .FirstOrDefaultAsync(a => a.ID == request.AssessmentId, cancellationToken);
            if (assessment == null)
                return Fail(ErrorType.NotFound, "Assessment not found.");

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, assessment.SectionID, cancellationToken);

            if (!authorized)
                return Fail(ErrorType.Forbidden, "You are not assigned to the section this assessment belongs to.");

            var existingAssignment = await _context.Assignments
                .FirstOrDefaultAsync(a => a.ID == request.AssessmentId, cancellationToken);
            if (existingAssignment != null)
                return Fail(ErrorType.Conflict, "An assignment already exists for this assessment.");

            var assignment = new Assignment
            {
                ID = assessment.ID,
                Description = request.Description,
                // Npgsql rejects a DateTime with Kind=Unspecified for a "timestamp with
                // time zone" column; a client that omits the UTC 'Z' suffix gets
                // Kind=Unspecified from JSON deserialization, so treat that as UTC.
                Deadline = EnsureUtc(request.Deadline),
                AllowLateSubmission = request.AllowLateSubmission,
                AllowResubmission = request.AllowResubmission
            };

            _context.Assignments.Add(assignment);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not create assignment due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.AssignmentCreated,
                _httpContextAccessor.GetUserId(),
                $"Created AssignmentID {assignment.ID} for AssessmentID {request.AssessmentId}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return await GetAssignmentByIdAsync(assignment.ID, caller, cancellationToken);
        }

        public async Task<ServiceResult<AssignmentDetailsDto>> UpdateAssignmentAsync(
            int assignmentId,
            AssignmentUpdateDto request,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var assignment = await _context.Assignments
                .Include(a => a.Assessment)
                .FirstOrDefaultAsync(a => a.ID == assignmentId, cancellationToken);
            if (assignment == null)
                return Fail(ErrorType.NotFound, "Assignment not found.");

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, assignment.Assessment.SectionID, cancellationToken);

            if (!authorized)
                return Fail(ErrorType.Forbidden, "You are not assigned to the section this assignment belongs to.");

            if (request.Description != null)
                assignment.Description = request.Description;

            if (request.Deadline.HasValue)
                assignment.Deadline = EnsureUtc(request.Deadline.Value);

            if (request.AllowLateSubmission.HasValue)
                assignment.AllowLateSubmission = request.AllowLateSubmission.Value;

            if (request.AllowResubmission.HasValue)
                assignment.AllowResubmission = request.AllowResubmission.Value;

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail(ErrorType.Conflict, "This assignment was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not update assignment due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.AssignmentUpdated,
                _httpContextAccessor.GetUserId(),
                $"Updated AssignmentID {assignment.ID}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return await GetAssignmentByIdAsync(assignment.ID, caller, cancellationToken);
        }

        public async Task<ServiceResult<AssignmentDetailsDto>> DeleteAssignmentAsync(
            int assignmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var assignment = await _context.Assignments
                .Include(a => a.Assessment)
                .Include(a => a.Materials)
                .FirstOrDefaultAsync(a => a.ID == assignmentId, cancellationToken);

            if (assignment == null)
                return Fail(ErrorType.NotFound, "Assignment not found.");

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, assignment.Assessment.SectionID, cancellationToken);

            if (!authorized)
                return Fail(ErrorType.Forbidden, "You are not assigned to the section this assignment belongs to.");

            var dto = ToDto(assignment);
            _context.Assignments.Remove(assignment);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Cannot delete this assignment because related records still reference it.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.AssignmentDeleted,
                _httpContextAccessor.GetUserId(),
                $"Deleted AssignmentID {assignmentId}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<AssignmentDetailsDto> { Success = true, Data = dto };
        }

        public async Task<ServiceResult<AssignmentMaterialDto>> UploadMaterialAsync(
            int assignmentId,
            AssignmentMaterialUploadDto request,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var sectionId = await AccessGuard.GetAssignmentSectionIdAsync(_context, assignmentId, cancellationToken);
            if (sectionId is null)
            {
                return Fail<AssignmentMaterialDto>(ErrorType.NotFound, "Assignment not found.");
            }

            // Materials are instructor-provided resources, so only teaching staff on this
            // section (or an admin) may attach one — a student holding a valid role for the
            // Get* endpoints elsewhere should not be able to upload here.
            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, sectionId.Value, cancellationToken);

            if (!authorized)
            {
                return Fail<AssignmentMaterialDto>(
                    ErrorType.Forbidden,
                    "You are not assigned to the section this assignment belongs to.");
            }

            var folder = $"materials/{assignmentId}";
            var saveResult = await _fileStorageService.SaveFileAsync(request.File, folder);
            if (!saveResult.Success)
            {
                return Fail<AssignmentMaterialDto>(saveResult.ErrorType, saveResult.ErrorMessage!);
            }

            var material = new AssignmentMaterial
            {
                AssignmentID = assignmentId,
                Title = request.Title ?? request.File.FileName,
                FileURL = saveResult.Data!,
                UploadedAt = DateTime.UtcNow
            };

            _context.AssignmentMaterials.Add(material);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<AssignmentMaterialDto>(ErrorType.Conflict, "Could not save this material due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.AssignmentMaterialUploaded,
                _httpContextAccessor.GetUserId(),
                $"Uploaded MaterialID {material.ID} ('{material.Title}') for AssignmentID {assignmentId}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<AssignmentMaterialDto>
            {
                Success = true,
                Data = new AssignmentMaterialDto(material.ID, material.Title, $"/api/assignments/{assignmentId}/materials/{material.ID}/file", material.UploadedAt)
            };
        }

        public async Task<ServiceResult<AssignmentMaterialDto>> DeleteMaterialAsync(
            int assignmentId,
            int materialId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var sectionId = await AccessGuard.GetAssignmentSectionIdAsync(_context, assignmentId, cancellationToken);
            if (sectionId is null)
            {
                return Fail<AssignmentMaterialDto>(ErrorType.NotFound, "Assignment not found.");
            }

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, sectionId.Value, cancellationToken);

            if (!authorized)
            {
                return Fail<AssignmentMaterialDto>(
                    ErrorType.Forbidden,
                    "You are not assigned to the section this assignment belongs to.");
            }

            var material = await _context.AssignmentMaterials
                .FirstOrDefaultAsync(m => m.ID == materialId && m.AssignmentID == assignmentId, cancellationToken);

            if (material is null)
            {
                return Fail<AssignmentMaterialDto>(ErrorType.NotFound, "Material not found.");
            }

            var dto = new AssignmentMaterialDto(material.ID, material.Title, $"/api/assignments/{assignmentId}/materials/{material.ID}/file", material.UploadedAt);

            _context.AssignmentMaterials.Remove(material);

            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail<AssignmentMaterialDto>(ErrorType.Conflict, "Could not delete this material due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.AssignmentMaterialDeleted,
                _httpContextAccessor.GetUserId(),
                $"Deleted MaterialID {materialId} from AssignmentID {assignmentId}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<AssignmentMaterialDto> { Success = true, Data = dto };
        }

        public async Task<ServiceResult<FileDownloadResult>> GetMaterialFileAsync(
            int assignmentId,
            int materialId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var sectionId = await AccessGuard.GetAssignmentSectionIdAsync(_context, assignmentId, cancellationToken);
            if (sectionId is null)
            {
                return Fail<FileDownloadResult>(ErrorType.NotFound, "Assignment not found.");
            }

            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_context, caller.PersonId, sectionId.Value, cancellationToken) ||
                await AccessGuard.IsEnrolledInSectionAsync(_context, caller.PersonId, sectionId.Value, cancellationToken);

            if (!authorized)
            {
                return Fail<FileDownloadResult>(ErrorType.Forbidden, "You do not have access to this assignment's materials.");
            }

            var material = await _context.AssignmentMaterials
                .AsNoTracking()
                .FirstOrDefaultAsync(m => m.ID == materialId && m.AssignmentID == assignmentId, cancellationToken);

            if (material is null)
            {
                return Fail<FileDownloadResult>(ErrorType.NotFound, "Material not found.");
            }

            var physicalPath = _fileStorageService.ResolvePhysicalPath(material.FileURL);
            if (!File.Exists(physicalPath))
            {
                return Fail<FileDownloadResult>(ErrorType.NotFound, "The stored file could not be found.");
            }

            return new ServiceResult<FileDownloadResult>
            {
                Success = true,
                Data = new FileDownloadResult(physicalPath, material.Title ?? Path.GetFileName(physicalPath))
            };
        }

        private static ServiceResult<AssignmentDetailsDto> Fail(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };

        private static DateTime EnsureUtc(DateTime value) =>
            value.Kind == DateTimeKind.Utc ? value : DateTime.SpecifyKind(value, DateTimeKind.Utc);
    }
}
