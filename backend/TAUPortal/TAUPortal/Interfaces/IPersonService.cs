using TAUPortal.Models.Tables;
using TAUPortal.Models.Common;
using TAUPortal.Dtos.Person;

namespace TAUPortal.Interfaces //Interface for Person Service
{
    public interface IPersonService
    {
        Task<List<PersonDetailsDto>> GetPeopleAsync();
        Task<PersonDetailsDto?> GetPersonByIdAsync(int id);
        Task<PersonDetailsDto?> UpdatePersonByIdAsync(int id, PersonUpdateDto person);
        Task<PersonDetailsDto?> CreatePersonAsync(PersonCreateDto request);
        Task<ServiceResult<PersonDetailsDto>> DeletePersonByIdAsync(int id);
    }
}
