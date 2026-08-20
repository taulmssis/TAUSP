using TAUPortal.Dtos.Person;
using TAUPortal.Models.Common;

namespace TAUPortal.Interfaces
{
    public interface IPersonService
    {
        Task<ServiceResult<List<PersonDetailsDto>>> GetPeopleAsync(
            int page,
            int pageSize,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<PersonDetailsDto>> GetPersonByIdAsync(
            int id,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<PersonDetailsDto>> CreatePersonAsync(
            PersonCreateDto request,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<PersonDetailsDto>> UpdatePersonByIdAsync(
            int id,
            PersonUpdateDto request,
            CancellationToken cancellationToken = default);

        Task<ServiceResult<PersonDetailsDto>> DeletePersonByIdAsync(
            int id,
            CancellationToken cancellationToken = default);
    }
}