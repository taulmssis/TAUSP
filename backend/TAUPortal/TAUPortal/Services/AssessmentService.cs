using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Assessment;
using TAUPortal.Interfaces;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class AssessmentService : IAssessmentService
    {
        private readonly TAUPortalDbContext _context;

        public AssessmentService(TAUPortalDbContext context)
        {
            _context = context;
        }

        public async Task<List<AssessmentDetailsDto>> GetAssessmentsAsync()
        {
            return await _context.Assessments
                .Select(a => new AssessmentDetailsDto(
                    a.ID,
                    a.SectionID,
                    a.Title,
                    a.Weight,
                    a.Type,
                    a.ScheduledStart,
                    a.ScheduledEnd
                ))
                .ToListAsync();
        }

        public async Task<AssessmentDetailsDto?> GetAssessmentDetailsAsync(
            int assessmentId)
        {
            return await _context.Assessments
                .Where(a => a.ID == assessmentId)
                .Select(a => new AssessmentDetailsDto(
                    a.ID,
                    a.SectionID,
                    a.Title,
                    a.Weight,
                    a.Type,
                    a.ScheduledStart,
                    a.ScheduledEnd
                ))
                .FirstOrDefaultAsync();
        }

        public async Task<List<AssessmentDetailsDto>> GetAssessmentsBySectionIdAsync(
            int sectionId)
        {
            return await _context.Assessments
                .Where(a => a.SectionID == sectionId)
                .Select(a => new AssessmentDetailsDto(
                    a.ID,
                    a.SectionID,
                    a.Title,
                    a.Weight,
                    a.Type,
                    a.ScheduledStart,
                    a.ScheduledEnd
                ))
                .ToListAsync();
        }

        public async Task<AssessmentDetailsDto?> CreateAssessmentAsync(
            AssessmentCreateDto request)
        {
            var section = await _context.Sections
                .FirstOrDefaultAsync(s => s.ID == request.SectionId);

            if (section == null)
                return null;

            var assessment = new Assessment
            {
                SectionID = request.SectionId,
                Type = request.Type,
                Title = request.Title,
                Weight = request.Weight,
                ScheduledStart = request.ScheduledStart,
                ScheduledEnd = request.ScheduledEnd
            };

            _context.Assessments.Add(assessment);

            await _context.SaveChangesAsync();

            return new AssessmentDetailsDto(
                assessment.ID,
                assessment.SectionID,
                assessment.Title,
                assessment.Weight,
                assessment.Type,
                assessment.ScheduledStart,
                assessment.ScheduledEnd
            );
        }

        public async Task<AssessmentDetailsDto?> UpdateAssessmentAsync(
            int assessmentId,
            AssessmentUpdateDto request)
        {
            var assessment = await _context.Assessments
                .FirstOrDefaultAsync(a => a.ID == assessmentId);

            if (assessment == null)
                return null;

            if (request.Title != null)
                assessment.Title = request.Title;

            if (request.Weight.HasValue)
                assessment.Weight = request.Weight.Value;

            if (request.Type.HasValue)
                assessment.Type = request.Type.Value;

            if (request.ScheduledStart.HasValue)
                assessment.ScheduledStart = request.ScheduledStart.Value;

            if (request.ScheduledEnd.HasValue)
                assessment.ScheduledEnd = request.ScheduledEnd.Value;

            await _context.SaveChangesAsync();

            return new AssessmentDetailsDto(
                assessment.ID,
                assessment.SectionID,
                assessment.Title,
                assessment.Weight,
                assessment.Type,
                assessment.ScheduledStart,
                assessment.ScheduledEnd
            );
        }

        public async Task<bool> DeleteAssessmentAsync(int assessmentId)
        {
            var assessment = await _context.Assessments
                .FirstOrDefaultAsync(a => a.ID == assessmentId);

            if (assessment == null)
                return false;

            _context.Assessments.Remove(assessment);

            await _context.SaveChangesAsync();

            return true;
        }
    }
}