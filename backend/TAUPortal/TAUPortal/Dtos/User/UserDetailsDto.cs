namespace TAUPortal.Dtos.User
{
    public record UserDetailsDto(
        int ID,
        int PersonID,
        int RoleID,
        string RoleName,
        string Username,
        string UniversityEmail,
        bool IsActive
        );
}
