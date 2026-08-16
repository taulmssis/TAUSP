using TAUPortal.Dtos.User;
public record UserCreatedDto(
    UserDetailsDto User,
    string TemporaryPassword
);