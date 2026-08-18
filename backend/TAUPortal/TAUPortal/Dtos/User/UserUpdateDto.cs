namespace TAUPortal.Dtos.User
{
    public record UserUpdateDto(
        string? UniversityEmail,
        int? RoleID,
        bool? IsActive
        );
}
