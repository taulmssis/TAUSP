using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Grading;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class GradingService : IGradingService
    {
        private readonly TAUPortalDbContext _db;

        public GradingService(TAUPortalDbContext db)
        {
            _db = db;
        }

        public async Task<ServiceResult<FinalGradeReferenceDto>> GetFinalReferenceAsync(int enrollmentId)
        {
            var enrollment = await _db.Enrollments
                .Include(e => e.Section)
                    .ThenInclude(s => s.Assessments)
                .FirstOrDefaultAsync(e => e.ID == enrollmentId);

            if (enrollment is null)
            {
                return new ServiceResult<FinalGradeReferenceDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Enrollment not found."
                };
            }

            var results = await _db.AssessmentResults
                .Include(r => r.Assessment)
                .Where(r => r.EnrollmentID == enrollmentId)
                .ToListAsync();

            var totalAssessments = enrollment.Section.Assessments.Count;

            if (results.Count == 0)
            {
                return new ServiceResult<FinalGradeReferenceDto>
                {
                    Success = true,
                    Data = new FinalGradeReferenceDto(enrollmentId, 0, 0, totalAssessments)
                };
            }

            decimal weightedScore;
            try
            {
                weightedScore = GradeCalculator.CalculateFinalResult(results);
            }
            catch (ArgumentException ex)
            {
                // Total weight of graded assessments isn't 1.0 yet (grading still in progress)
                return new ServiceResult<FinalGradeReferenceDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Validation,
                    ErrorMessage = ex.Message
                };
            }

            return new ServiceResult<FinalGradeReferenceDto>
            {
                Success = true,
                Data = new FinalGradeReferenceDto(enrollmentId, weightedScore, results.Count, totalAssessments)
            };
        }

        public async Task<ServiceResult<SectionGradeDetailsDto>> SubmitLetterGradeAsync(int enrollmentId, SectionGradeUpsertDto dto)
        {
            var enrollment = await _db.Enrollments.AnyAsync(e => e.ID == enrollmentId);
            if (!enrollment)
            {
                return new ServiceResult<SectionGradeDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.NotFound,
                    ErrorMessage = "Enrollment not found."
                };
            }

            if (string.IsNullOrWhiteSpace(dto.LetterGrade))
            {
                return new ServiceResult<SectionGradeDetailsDto>
                {
                    Success = false,
                    ErrorType = ErrorType.Validation,
                    ErrorMessage = "Letter grade is required."
                };
            }

            var sectionGrade = await _db.SectionGrades.FirstOrDefaultAsync(g => g.EnrollmentID == enrollmentId);
            var now = DateTime.UtcNow;

            if (sectionGrade is null)
            {
                sectionGrade = new SectionGrade
                {
                    EnrollmentID = enrollmentId,
                    LetterGrade = dto.LetterGrade,
                    RecordedAt = now,
                    UpdatedAt = now
                };
                _db.SectionGrades.Add(sectionGrade);
            }
            else
            {
                sectionGrade.LetterGrade = dto.LetterGrade;
            }

            await _db.SaveChangesAsync();

            return new ServiceResult<SectionGradeDetailsDto>
            {
                Success = true,
                Data = new SectionGradeDetailsDto(
                    sectionGrade.EnrollmentID,
                    sectionGrade.LetterGrade,
                    sectionGrade.RecordedAt,
                    sectionGrade.UpdatedAt
                )
            };
        }
    }
}