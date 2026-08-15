using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Person
{
    public record PersonDetailsDto(
        int PersonId,
        string FirstName,
        string LastName,
        string FatherName,
        DateOnly BirthDate,
        string? Phone,
        string? PersonalEmail,
        string? Nationality,
        string? City,
        string? Address,
        string? Country,
        Gender Gender
    );
}