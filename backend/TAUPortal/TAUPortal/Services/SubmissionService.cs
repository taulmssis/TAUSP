using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Submission;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class SubmissionService : ISubmissionService
    {
        private readonly TAUPortalDbContext _db;
        private readonly IFileStorageService _fileStorageService;
        private readonly IAuditLogService _auditLogService;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public SubmissionService(
            TAUPortalDbContext db,
            IFileStorageService fileStorageService,
            IAuditLogService auditLogService,
            IHttpContextAccessor httpContextAccessor)
        {
            _db = db;
            _fileStorageService = fileStorageService;
            _auditLogService = auditLogService;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<ServiceResult<SubmissionDetailsDto>> SubmitAsync(
            int assignmentId,
            int enrollmentId,
            SubmissionUploadDto dto,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var assignment = await _db.Assignments
                .Include(a => a.Assessment)
                .FirstOrDefaultAsync(a => a.ID == assignmentId, cancellationToken);

            if (assignment is null)
            {
                return Fail<SubmissionDetailsDto>(ErrorType.NotFound, "Assignment not found.");
            }

            var sectionId = assignment.Assessment.SectionID;

            // The enrollment must sit in the same section as the assignment, otherwise work
            // could be filed against a section the assignment does not belong to.
            var enrollmentSectionId = await AccessGuard.GetEnrollmentSectionIdAsync(_db, enrollmentId, cancellationToken);
            if (enrollmentSectionId is null)
            {
                return Fail<SubmissionDetailsDto>(ErrorType.NotFound, "Enrollment not found.");
            }

            if (enrollmentSectionId.Value != sectionId)
            {
                return Fail<SubmissionDetailsDto>(
                    ErrorType.Validation,
                    "This enrollment does not belong to the same section as this assignment.");
            }

            // Without this the enrollment id is just a number from the route: any signed-in
            // student could file work against somebody else's enrollment.
            var authorized = await AuthorizeEnrollmentAsync(caller, enrollmentId, sectionId, cancellationToken);
            if (!authorized)
            {
                return Fail<SubmissionDetailsDto>(
                    ErrorType.Forbidden,
                    "You may only submit against your own enrollment.");
            }

            var submission = await _db.StudentSubmissions
                .Include(s => s.SubmissionFiles)
                .FirstOrDefaultAsync(
                    s => s.AssignmentID == assignmentId && s.EnrollmentID == enrollmentId,
                    cancellationToken);

            var now = DateTime.UtcNow;
            var isLate = now > assignment.Deadline;

            if (isLate && !assignment.AllowLateSubmission)
            {
                return Fail<SubmissionDetailsDto>(ErrorType.Validation, "The deadline has passed and late submissions are not allowed.");
            }

            if (submission is not null && !assignment.AllowResubmission)
            {
                return Fail<SubmissionDetailsDto>(ErrorType.Conflict, "Resubmission is not allowed for this assignment.");
            }

            var folder = $"submissions/{assignmentId}-{enrollmentId}";
            var fileUrl = await _fileStorageService.SaveFileAsync(dto.File, folder);

            // The file is stored on disk under a generated name (see FileStorageService),
            // so the student/instructor's original file name is kept here purely for
            // display — it is never used to build a file-system path.
            var fileTitle = dto.File.FileName;

            var isResubmission = submission is not null;

            if (submission is null)
            {
                submission = new StudentSubmission
                {
                    AssignmentID = assignmentId,
                    EnrollmentID = enrollmentId,
                    SubmittedAt = now
                };

                // Attached through the navigation collection so the row and its file are
                // written in one save. Saving the submission first and the file second left
                // an orphaned submission behind whenever the second save failed.
                submission.SubmissionFiles.Add(new SubmissionFile
                {
                    Title = fileTitle,
                    FileURL = fileUrl
                });

                _db.StudentSubmissions.Add(submission);
            }
            else
            {
                submission.SubmittedAt = now;
                var existingFile = submission.SubmissionFiles.FirstOrDefault();
                if (existingFile is null)
                {
                    submission.SubmissionFiles.Add(new SubmissionFile
                    {
                        SubmissionID = submission.ID,
                        Title = fileTitle,
                        FileURL = fileUrl
                    });
                }
                else
                {
                    existingFile.Title = fileTitle;
                    existingFile.FileURL = fileUrl;
                }
            }

            // The existing-submission lookup above isn't atomic with this save, so two
            // concurrent submissions for the same enrollment can collide; report that as a
            // Conflict rather than letting it surface as an unhandled exception.
            try
            {
                await _db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Fail<SubmissionDetailsDto>(
                    ErrorType.Conflict,
                    "This submission was modified by someone else. Please reload and try again.");
            }
            catch (DbUpdateException)
            {
                return Fail<SubmissionDetailsDto>(
                    ErrorType.Conflict,
                    "Could not save this submission due to a data conflict.");
            }

            await _auditLogService.LogAsync(
                AuditEventType.SubmissionCreated,
                _httpContextAccessor.GetUserId(),
                $"{(isResubmission ? "Resubmitted" : "Submitted")} SubmissionID {submission.ID} for AssignmentID {assignmentId}, EnrollmentID {enrollmentId}{(isLate ? " (late)" : "")}.",
                _httpContextAccessor.GetIpAddress(),
                cancellationToken);

            return new ServiceResult<SubmissionDetailsDto>
            {
                Success = true,
                Data = new SubmissionDetailsDto(submission.ID, submission.AssignmentID, submission.SubmittedAt, isLate, fileUrl, fileTitle)
            };
        }

        public async Task<ServiceResult<SubmissionDetailsDto>> GetForStudentAsync(
            int assignmentId,
            int enrollmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var sectionId = await AccessGuard.GetAssignmentSectionIdAsync(_db, assignmentId, cancellationToken);
            if (sectionId is null)
            {
                return Fail<SubmissionDetailsDto>(ErrorType.NotFound, "Assignment not found.");
            }

            // Checked before the submission is read so a caller cannot use the 404/200
            // difference to probe whether another student has submitted.
            var authorized = await AuthorizeEnrollmentAsync(caller, enrollmentId, sectionId.Value, cancellationToken);
            if (!authorized)
            {
                return Fail<SubmissionDetailsDto>(
                    ErrorType.Forbidden,
                    "You may only view your own submission.");
            }

            var submission = await _db.StudentSubmissions
                .AsNoTracking()
                .Include(s => s.SubmissionFiles)
                .Include(s => s.Assignment)
                .FirstOrDefaultAsync(
                    s => s.AssignmentID == assignmentId && s.EnrollmentID == enrollmentId,
                    cancellationToken);

            if (submission is null)
            {
                return Fail<SubmissionDetailsDto>(ErrorType.NotFound, "Submission not found.");
            }

            var isLate = submission.SubmittedAt > submission.Assignment.Deadline;
            var file = submission.SubmissionFiles.FirstOrDefault();

            return new ServiceResult<SubmissionDetailsDto>
            {
                Success = true,
                Data = new SubmissionDetailsDto(submission.ID, submission.AssignmentID, submission.SubmittedAt, isLate, file?.FileURL, file?.Title)
            };
        }

        public async Task<ServiceResult<List<SubmissionDetailsDto>>> GetAllForAssignmentAsync(
            int assignmentId,
            CallerContext caller,
            CancellationToken cancellationToken = default)
        {
            var sectionId = await AccessGuard.GetAssignmentSectionIdAsync(_db, assignmentId, cancellationToken);
            if (sectionId is null)
            {
                return Fail<List<SubmissionDetailsDto>>(ErrorType.NotFound, "Assignment not found.");
            }

            // Reading the whole class's work requires staffing that class, not merely
            // holding an instructor role somewhere in the university.
            var authorized = caller.IsAdmin ||
                await AccessGuard.IsSectionStaffAsync(_db, caller.PersonId, sectionId.Value, cancellationToken);

            if (!authorized)
            {
                return Fail<List<SubmissionDetailsDto>>(
                    ErrorType.Forbidden,
                    "You are not assigned to the section this assignment belongs to.");
            }

            var submissions = await _db.StudentSubmissions
                .AsNoTracking()
                .Include(s => s.SubmissionFiles)
                .Include(s => s.Assignment)
                .Where(s => s.AssignmentID == assignmentId)
                .ToListAsync(cancellationToken);

            var dtos = submissions.Select(s => new SubmissionDetailsDto(
                s.ID,
                s.AssignmentID,
                s.SubmittedAt,
                s.SubmittedAt > s.Assignment.Deadline,
                s.SubmissionFiles.FirstOrDefault()?.FileURL,
                s.SubmissionFiles.FirstOrDefault()?.Title
            )).ToList();

            return new ServiceResult<List<SubmissionDetailsDto>>
            {
                Success = true,
                Data = dtos
            };
        }

        private async Task<bool> AuthorizeEnrollmentAsync(
            CallerContext caller,
            int enrollmentId,
            int sectionId,
            CancellationToken cancellationToken)
        {
            if (caller.IsAdmin)
                return true;

            if (await AccessGuard.OwnsEnrollmentAsync(_db, caller.PersonId, enrollmentId, cancellationToken))
                return true;

            return await AccessGuard.IsSectionStaffAsync(_db, caller.PersonId, sectionId, cancellationToken);
        }

        private static ServiceResult<T> Fail<T>(ErrorType errorType, string? message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };

    }
}
