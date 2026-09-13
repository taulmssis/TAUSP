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
        Task<ServiceResult<SectionDto>> AddStaffAsync(int sectionID, SectionAddStaffDto request, CallerContext caller, CancellationToken cancellationToken = default);
        Task<ServiceResult<SectionDto>> RemoveStaffAsync(int sectionId, int personId, CallerContext caller, CancellationToken cancellationToken = default);
        Task<ServiceResult<SectionDto>> DeleteSectionAsync(int sectionId, CancellationToken cancellationToken = default);
        Task<ServiceResult<SectionDto>> SetRegistrationWindowAsync(int sectionId, SectionRegistrationWindowDto request, CancellationToken cancellationToken = default);
    }
}
