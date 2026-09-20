using TAUPortal.Dtos;
using TAUPortal.Dtos.Course;
using TAUPortal.Dtos.Enrollment;
using TAUPortal.Dtos.Instructor;
using TAUPortal.Dtos.Section;
using TAUPortal.Dtos.Student;

namespace TAUPortal.Interfaces
{
    public interface IInstructorService
    {
        Task<ServiceResult<List<InstructorDetailsDto>>> GetInstructorsAsync(
            CancellationToken cancellationToken = default);
        Task<ServiceResult<InstructorDetailsDto>> GetInstructorByIdAsync(
            int instructorId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<InstructorDetailsDto>> GetInstructorByPersonIdAsync(
            int personId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<List<SectionDetailsDto>>> GetMySectionsAsync(
            int personId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<List<StudentDetailsDto>>> GetMySectionStudentsAsync(
            int personId,
            int sectionId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<List<DroppedStudentDto>>> GetMySectionDroppedStudentsAsync(
            int personId,
            int sectionId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<List<CourseDetailsDto>>> GetMyManagedDepartmentCoursesAsync(
            int personId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<List<SectionDetailsDto>>> GetMyManagedDepartmentSectionsAsync(
            int personId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<List<InstructorDetailsDto>>> GetMyManagedDepartmentInstructorsAsync(
            int personId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<List<StudentDetailsDto>>> GetMyManagedDepartmentStudentsAsync(
            int personId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<RegistrationOverviewDto>> GetPendingRegistrationsForManagedDepartmentAsync(
            int personId,
            CancellationToken cancellationToken = default);
        // Pending drop requests (PendingWithdrawal) for the same Department Head
        // registration-approval page - a flat list rather than course/section cards,
        // since a drop request has no capacity/Accept-All angle.
        Task<ServiceResult<WithdrawalOverviewDto>> GetPendingWithdrawalsForManagedDepartmentAsync(
            int personId,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<InstructorDetailsDto>> CreateInstructorAsync(
            InstructorCreateDto request,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<InstructorDetailsDto>> UpdateInstructorAsync(
            int instructorId,
            InstructorUpdateDto request,
            CancellationToken cancellationToken = default);
        Task<ServiceResult<InstructorDetailsDto>> DeleteInstructorAsync(
            int instructorId,
            CancellationToken cancellationToken = default);
    }
}