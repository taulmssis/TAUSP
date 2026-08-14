using TAUPortal.Models.Tables;
using TAUPortal.Dtos;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IPersonService
    {
        Task<List<Person>> GetPeopleAsync();
        Task<Person?> GetPersonByIdAsync(int id);
        Task<Person?> UpdatePersonByIdAsync(int id, PersonUpdateDto person);
        Task<Person?> CreatePersonAsync(PersonCreateDto request);
        Task<ServiceResult<Person>> DeletePersonByIdAsync(int id);
    }
}
