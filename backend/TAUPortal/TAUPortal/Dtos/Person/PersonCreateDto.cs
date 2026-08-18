using System.ComponentModel.DataAnnotations;
using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Person
{
    public record PersonCreateDto(
        [Required][StringLength(20, MinimumLength = 3)] string FirstName,
        [Required][StringLength(20, MinimumLength = 3)] string LastName,
        [Required][StringLength(20, MinimumLength = 3)] string FatherName,
        DateOnly BirthDate,
        string? Phone,
        Gender Gender,
        string? PersonalEmail,
        string? Nationality,
        string? Country,
        string? City,
        string? Address
    );
}