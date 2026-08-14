using Microsoft.AspNetCore.Antiforgery;
using System.ComponentModel.DataAnnotations;
using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Person
{
    public record PersonCreateDto(
        [Required] [StringLength(20, MinimumLength = 3)] string FirstName,
        [Required][StringLength(20, MinimumLength = 3)] string LastName,
        [Required][StringLength(20, MinimumLength = 3)] string FatherName,
        /*[Custom Date Validation gelecek (indi yazmaga axot olmadi)] */DateOnly BirthDate,
        string? Phone,
        Gender Gender
        );
    
}
