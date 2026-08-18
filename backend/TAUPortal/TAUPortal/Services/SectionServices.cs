using TAUPortal.Data;
using TAUPortal.Dtos.Section;
using TAUPortal.Interfaces;
using TAUPortal.Models.Common;
using TAUPortal.Models.Enums;
using TAUPortal.Models.Tables;

namespace TAUPortal.Services
{
    public class SectionServices : ISectionService
    {
        private readonly TAUPortalDbContext _context;
        public SectionServices(TAUPortalDbContext context) => _context = context;

        public Task<ServiceResult<SectionDto>> AddStaffAsync(int sectionID, SectionAddStaffDto request)
        {
            throw new NotImplementedException();
        }

        public Task<SectionDto?> CreateSectionAsync(SectionCreateDto request)
        {
            throw new NotImplementedException();
        }

        public Task<ServiceResult<SectionDto>> DeleteSectionAsync(int sectionId)
        {
            throw new NotImplementedException();
        }

        public Task<SectionDto?> GetSectionByIdAsync(int sectionId)
        {
            throw new NotImplementedException();
        }

        public Task<List<SectionDto>> GetSectionsAsync()
        {
            throw new NotImplementedException();
        }

        public Task<List<SectionDto>> GetSectionsByCourseAsync(int courseId)
        {
            throw new NotImplementedException();
        }

        public Task<ServiceResult<SectionDto>> RemoveStaffAsync(int sectionId, int personId)
        {
            throw new NotImplementedException();
        }

        public Task<ServiceResult<SectionDto>> UpdateSectionAsync(int sectionId, SectionUpdateDto request)
        {
            throw new NotImplementedException();
        }

        // on its way
    }
}
