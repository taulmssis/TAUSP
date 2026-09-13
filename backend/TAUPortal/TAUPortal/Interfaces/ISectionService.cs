using TAUPortal.Dtos.Section;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface ISectionService
    {
        Task<List<SectionDto>> GetSectionsAsync(CancellationToken cancellationToken = default);
        Task<List<SectionDto>> GetSectionsByCourseAsync(int courseId, CancellationToken cancellationToken = default);
        Task<ServiceResult<SectionDto>> GetSectionByIdAsync(int sectionId, CancellationToken cancellationToken = default);
        Task<ServiceResult<SectionDto>> CreateSectionAsync(SectionCreateDto request, CancellationToken cancellationToken = default);
        Task<ServiceResult<SectionDto>> UpdateSectionAsync(int sectionId, SectionUpdateDto request, CancellationToken cancellationToken = default);
        // CallerContext added so a DepartmentHead can be authorized here too (scoped to
        // their own department) - previously Admin-only, which blocked coordinators from
        // ever assigning/removing staff on sections in their own department.
        Task<ServiceResult<SectionDto>> AddStaffAsync(int sectionID, SectionAddStaffDto request, CallerContext caller, CancellationToken cancellationToken = default);
        Task<ServiceResult<SectionDto>> RemoveStaffAsync(int sectionId, int personId, CallerContext caller, CancellationToken cancellationToken = default);
        Task<ServiceResult<SectionDto>> DeleteSectionAsync(int sectionId, CancellationToken cancellationToken = default);
    }
}
