// Services/SubmissionService.cs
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

        public SubmissionService(TAUPortalDbContext db, IFileStorageService fileStorageService)
        {
            _db = db;
            _fileStorageService = fileStorageService;
        }

        public async Task<ServiceResult<SubmissionDetailsDto>> SubmitAsync(int assignmentId, int enrollmentId, SubmissionUploadDto dto)
        {
            var assignment = await _db.Assignments.FirstOrDefaultAsync(a => a.ID == assignmentId);
            if (assignment is null)
            {
                return new ServiceResult<SubmissionDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Assignment not found."
                };
            }

            var submission = await _db.StudentSubmissions
                .Include(s => s.SubmissionFiles)
                .FirstOrDefaultAsync(s => s.AssignmentID == assignmentId && s.EnrollmentID == enrollmentId);

            var now = DateTime.UtcNow;
            var isLate = now > assignment.Deadline;

            if (isLate && !assignment.AllowLateSubmission)
            {
                return new ServiceResult<SubmissionDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Validation,
                    ErrorMessage = "The deadline has passed and late submissions are not allowed."
                };
            }

            if (submission is not null && !assignment.AllowResubmission)
            {
                return new ServiceResult<SubmissionDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Conflict,
                    ErrorMessage = "Resubmission is not allowed for this assignment."
                };
            }

            var folder = $"submissions/{assignmentId}-{enrollmentId}";
            var fileUrl = await _fileStorageService.SaveFileAsync(dto.File, folder);

            if (submission is null)
            {
                submission = new StudentSubmission
                {
                    AssignmentID = assignmentId,
                    EnrollmentID = enrollmentId,
                    SubmittedAt = now
                };
                _db.StudentSubmissions.Add(submission);
                await _db.SaveChangesAsync();

                submission.SubmissionFiles.Add(new SubmissionFile
                {
                    SubmissionID = submission.ID,
                    FileURL = fileUrl
                });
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
                        FileURL = fileUrl
                    });
                }
                else
                {
                    existingFile.FileURL = fileUrl;
                }
            }

            await _db.SaveChangesAsync();

            return new ServiceResult<SubmissionDetailsDto>
            {
                Success = true,
                Data = new SubmissionDetailsDto(submission.ID, submission.AssignmentID, submission.SubmittedAt, isLate, fileUrl)
            };
        }

        public async Task<ServiceResult<SubmissionDetailsDto>> GetForStudentAsync(int assignmentId, int enrollmentId)
        {
            var submission = await _db.StudentSubmissions
                .Include(s => s.SubmissionFiles)
                .Include(s => s.Assignment)
                .FirstOrDefaultAsync(s => s.AssignmentID == assignmentId && s.EnrollmentID == enrollmentId);

            if (submission is null)
            {
                return new ServiceResult<SubmissionDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Submission not found."
                };
            }

            var isLate = submission.SubmittedAt > submission.Assignment.Deadline;
            var fileUrl = submission.SubmissionFiles.FirstOrDefault()?.FileURL;

            return new ServiceResult<SubmissionDetailsDto>
            {
                Success = true,
                Data = new SubmissionDetailsDto(submission.ID, submission.AssignmentID, submission.SubmittedAt, isLate, fileUrl)
            };
        }

        public async Task<ServiceResult<List<SubmissionDetailsDto>>> GetAllForAssignmentAsync(int assignmentId)
        {
            var submissions = await _db.StudentSubmissions
                .Include(s => s.SubmissionFiles)
                .Include(s => s.Assignment)
                .Where(s => s.AssignmentID == assignmentId)
                .ToListAsync();

            var dtos = submissions.Select(s => new SubmissionDetailsDto(
                s.ID,
                s.AssignmentID,
                s.SubmittedAt,
                s.SubmittedAt > s.Assignment.Deadline,
                s.SubmissionFiles.FirstOrDefault()?.FileURL
            )).ToList();

            return new ServiceResult<List<SubmissionDetailsDto>>
            {
                Success = true,
                Data = dtos
            };
        }
    }
}