using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Person
{
    public record PersonUpdateDto(
        string? FirstName,
        string? LastName,
        string? FatherName,
        DateOnly? BirthDate,
        string? Phone,
        Gender? Gender
        );
}
