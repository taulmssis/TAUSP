namespace TAUPortal.Dtos.User
{
    public record UserCreateDto(
        int PersonID,
        int RoleID,
        string UniversityEmail
        );
}
