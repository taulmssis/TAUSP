using TAUPortal.Dtos.Section;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface ISectionService
    {
        Task<List<SectionDto>> GetSectionsAsync();
        Task<List<SectionDto>> GetSectionsByCourseAsync(int courseId);
        Task<SectionDto?> GetSectionByIdAsync(int sectionId);
        Task<SectionDto?> CreateSectionAsync(SectionCreateDto request);
        Task<ServiceResult<SectionDto>> UpdateSectionAsync(int sectionId, SectionUpdateDto request);
        Task<ServiceResult<SectionDto>> AddStaffAsync(int sectionID, SectionAddStaffDto request);
        Task<ServiceResult<SectionDto>> RemoveStaffAsync(int sectionId, int personId);
        Task<ServiceResult<SectionDto>> DeleteSectionAsync(int sectionId);
    }
}