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
        public AssignmentService(TAUPortalDbContext context) => _context = context;

        private static readonly System.Linq.Expressions.Expression<Func<Assignment, AssignmentDetailsDto>> ProjectToDto =
            a => new AssignmentDetailsDto(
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
                    .Select(m => new AssignmentMaterialDto(m.ID, m.Title, m.FileURL, m.UploadedAt))
                    .ToList()
            );

        public async Task<List<AssignmentDetailsDto>> GetAssignmentsAsync(CancellationToken cancellationToken = default)
        {
            return await _context.Assignments
                .AsNoTracking()
                .Select(ProjectToDto)
                .ToListAsync(cancellationToken);
        }

        public async Task<ServiceResult<AssignmentDetailsDto>> GetAssignmentByIdAsync(int assignmentId, CancellationToken cancellationToken = default)
        {
            var assignment = await _context.Assignments
                .AsNoTracking()
                .Where(a => a.ID == assignmentId)
                .Select(ProjectToDto)
                .FirstOrDefaultAsync(cancellationToken);

            if (assignment == null)
                return Fail(ErrorType.NotFound, "Assignment not found.");

            return new ServiceResult<AssignmentDetailsDto> { Success = true, Data = assignment };
        }

        public async Task<ServiceResult<AssignmentDetailsDto>> CreateAssignmentAsync(AssignmentCreateDto request, CancellationToken cancellationToken = default)
        {
            var assessment = await _context.Assessments
                .FirstOrDefaultAsync(a => a.ID == request.AssessmentId, cancellationToken);
            if (assessment == null)
                return Fail(ErrorType.NotFound, "Assessment not found.");

            // An Assessment can have at most one Assignment.
            var existingAssignment = await _context.Assignments
                .FirstOrDefaultAsync(a => a.ID == request.AssessmentId, cancellationToken);
            if (existingAssignment != null)
                return Fail(ErrorType.Conflict, "An assignment already exists for this assessment.");

            var assignment = new Assignment
            {
                ID = assessment.ID,
                Description = request.Description,
                Deadline = request.Deadline,
                AllowLateSubmission = request.AllowLateSubmission,
                AllowResubmission = request.AllowResubmission
            };

            _context.Assignments.Add(assignment);

            // The existing-assignment check above isn't atomic with this insert, so a
            // concurrent request can still race past it; Assignment.ID shares Assessment's
            // primary key, so a collision hits that constraint and lands here as Conflict.
            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not create assignment due to a data conflict.");
            }

            return await GetAssignmentByIdAsync(assignment.ID, cancellationToken);
        }

        public async Task<ServiceResult<AssignmentDetailsDto>> UpdateAssignmentAsync(int assignmentId, AssignmentUpdateDto request, CancellationToken cancellationToken = default)
        {
            var assignment = await _context.Assignments.FirstOrDefaultAsync(a => a.ID == assignmentId, cancellationToken);
            if (assignment == null)
                return Fail(ErrorType.NotFound, "Assignment not found.");

            if (request.Description != null)
                assignment.Description = request.Description;

            if (request.Deadline.HasValue)
                assignment.Deadline = request.Deadline.Value;

            if (request.AllowLateSubmission.HasValue)
                assignment.AllowLateSubmission = request.AllowLateSubmission.Value;

            if (request.AllowResubmission.HasValue)
                assignment.AllowResubmission = request.AllowResubmission.Value;

            // No uniqueness rule is re-checked for an update, so this only guards
            // against constraint violations the DB itself enforces.
            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Could not update assignment due to a data conflict.");
            }

            return await GetAssignmentByIdAsync(assignment.ID, cancellationToken);
        }

        public async Task<ServiceResult<AssignmentDetailsDto>> DeleteAssignmentAsync(int assignmentId, CancellationToken cancellationToken = default)
        {
            var assignment = await _context.Assignments
                .AsNoTracking()
                .Where(a => a.ID == assignmentId)
                .Select(ProjectToDto)
                .FirstOrDefaultAsync(cancellationToken);

            if (assignment == null)
                return Fail(ErrorType.NotFound, "Assignment not found.");

            var entity = await _context.Assignments.FirstAsync(a => a.ID == assignmentId, cancellationToken);
            _context.Assignments.Remove(entity);

            // AssignmentMaterial/StudentSubmission are Cascade-deleted from Assignment, so
            // this mainly guards against any other constraint violation the DB enforces
            // rather than a foreign-key conflict.
            try
            {
                await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Fail(ErrorType.Conflict, "Cannot delete this assignment because related records still reference it.");
            }

            return new ServiceResult<AssignmentDetailsDto> { Success = true, Data = assignment };
        }

        private static ServiceResult<AssignmentDetailsDto> Fail(ErrorType errorType, string message)
            => new() { Success = false, ErrorType = errorType, ErrorMessage = message };
    }
}
