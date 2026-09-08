using TAUPortal.Models.Enums;

namespace TAUPortal.Dtos.Student
{
    public record StudentDetailsDto(

        int Id,
        string StudentNumber,
        string FirstName,
        string LastName,
        string FatherName,
        //string? Username,
        string? UniversityEmail,
        string? PersonalEmail,
        string? Phone,
        DateOnly BirthDate,
        DateOnly AdmissionDate,
        string DepartmentName,
        decimal? CurrentCGPA,
        string? Nationality,
        string? Country,
        string? City,
        string? Address,
        Gender Gender,
        int YearOfStudy,
        bool IsGraduated
        );
}