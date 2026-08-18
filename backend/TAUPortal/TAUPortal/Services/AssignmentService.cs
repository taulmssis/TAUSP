using Microsoft.EntityFrameworkCore;
using TAUPortal.Data;
using TAUPortal.Dtos.Assignment;
using TAUPortal.Dtos.Assignment;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class AssignmentService : IAssignmentService
    {
        private readonly TAUPortalDbContext _context;

        public AssignmentService(TAUPortalDbContext context)
        {
            _context = context;
        }

        public async Task<List<AssignmentDetailsDto>> GetAssignmentsAsync()
        {
            return await _context.Assignments
                .AsNoTracking()
                .Select(a => new AssignmentDetailsDto(
                    a.ID,
                    a.ID, // Assignment ID = Assessment ID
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
                            m.FileURL,
                            m.UploadedAt
                        ))
                        .ToList()
                ))
                .ToListAsync();
        }

        public async Task<AssignmentDetailsDto?> GetAssignmentByIdAsync(
            int assignmentId)
        {
            return await _context.Assignments
                .AsNoTracking()
                .Where(a => a.ID == assignmentId)
                .Select(a => new AssignmentDetailsDto(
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
                            m.FileURL,
                            m.UploadedAt
                        ))
                        .ToList()
                ))
                .FirstOrDefaultAsync();
        }

        public async Task<AssignmentDetailsDto?> CreateAssignmentAsync(
            AssignmentCreateDto request)
        {
            var assessment = await _context.Assessments
                .FirstOrDefaultAsync(a => a.ID == request.AssessmentId);

            if (assessment == null)
                return null;

            // An Assessment can have at most one Assignment.
            var existingAssignment = await _context.Assignments
                .FirstOrDefaultAsync(a => a.ID == request.AssessmentId);

            if (existingAssignment != null)
                return null;

            var assignment = new Assignment
            {
                ID = assessment.ID,
                Description = request.Description,
                Deadline = request.Deadline,
                AllowLateSubmission = request.AllowLateSubmission,
                AllowResubmission = request.AllowResubmission
            };

            _context.Assignments.Add(assignment);

            await _context.SaveChangesAsync();

            return await GetAssignmentByIdAsync(assignment.ID);
        }

        public async Task<AssignmentDetailsDto?> UpdateAssignmentAsync(
            int assignmentId,
            AssignmentUpdateDto request)
        {
            var assignment = await _context.Assignments
                .FirstOrDefaultAsync(a => a.ID == assignmentId);

            if (assignment == null)
                return null;

            if (request.Description != null)
                assignment.Description = request.Description;

            if (request.Deadline.HasValue)
                assignment.Deadline = request.Deadline.Value;

            if (request.AllowLateSubmission.HasValue)
                assignment.AllowLateSubmission =
                    request.AllowLateSubmission.Value;

            if (request.AllowResubmission.HasValue)
                assignment.AllowResubmission =
                    request.AllowResubmission.Value;

            await _context.SaveChangesAsync();

            return await GetAssignmentByIdAsync(assignment.ID);
        }

        public async Task<ServiceResult<AssignmentDetailsDto>> DeleteAssignmentAsync(
            int assignmentId)
        {
            var assignment = await _context.Assignments
                .AsNoTracking()
                .Where(a => a.ID == assignmentId)
                .Select(a => new AssignmentDetailsDto(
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
                            m.FileURL,
                            m.UploadedAt
                        ))
                        .ToList()
                ))
                .FirstOrDefaultAsync();

            if (assignment == null)
            {
                return new ServiceResult<AssignmentDetailsDto>
                {
                    Success = false,
                    ErrorMessage = "Assignment not found."
                };
            }

            var entity = await _context.Assignments
                .FirstAsync(a => a.ID == assignmentId);

            _context.Assignments.Remove(entity);

            await _context.SaveChangesAsync();

            return new ServiceResult<AssignmentDetailsDto>
            {
                Success = true,
                Data = assignment
            };
        }
    }
}