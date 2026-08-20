using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Grading;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class AssessmentResultService : IAssessmentResultService
    {
        private readonly TAUPortalDbContext _db;

        public AssessmentResultService(TAUPortalDbContext db)
        {
            _db = db;
        }

        public async Task<ServiceResult<AssessmentResultDetailsDto>> UpsertAsync(int assessmentId, AssessmentResultUpsertDto dto)
        {
            var assessment = await _db.Assessments.FirstOrDefaultAsync(a => a.ID == assessmentId);
            if (assessment is null)
            {
                return new ServiceResult<AssessmentResultDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Assessment not found."
                };
            }

            if (dto.Score < 0 || dto.Score > 100)
            {
                return new ServiceResult<AssessmentResultDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Validation,
                    ErrorMessage = "Score must be between 0 and 100."
                };
            }

            var enrollmentExists = await _db.Enrollments.AnyAsync(e => e.ID == dto.EnrollmentId);
            if (!enrollmentExists)
            {
                return new ServiceResult<AssessmentResultDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Enrollment not found."
                };
            }

            var result = await _db.AssessmentResults
                .FirstOrDefaultAsync(r => r.AssessmentID == assessmentId && r.EnrollmentID == dto.EnrollmentId);

            if (result is null)
            {
                result = new AssessmentResult
                {
                    AssessmentID = assessmentId,
                    EnrollmentID = dto.EnrollmentId,
                    Score = dto.Score
                };
                _db.AssessmentResults.Add(result);
            }
            else
            {
                result.Score = dto.Score;
            }

            await _db.SaveChangesAsync();

            return new ServiceResult<AssessmentResultDetailsDto>
            {
                Success = true,
                Data = new AssessmentResultDetailsDto(result.ID, result.AssessmentID, result.EnrollmentID, result.Score)
            };
        }

        public async Task<ServiceResult<List<AssessmentResultDetailsDto>>> GetForAssessmentAsync(int assessmentId)
        {
            var results = await _db.AssessmentResults
                .Where(r => r.AssessmentID == assessmentId)
                .ToListAsync();

            var dtos = results.Select(r =>
                new AssessmentResultDetailsDto(r.ID, r.AssessmentID, r.EnrollmentID, r.Score)
            ).ToList();

            return new ServiceResult<List<AssessmentResultDetailsDto>>
            {
                Success = true,
                Data = dtos
            };
        }
    }
}