using TAUPortal.Models.Enums;

public class ServiceResult<T>
{
    public bool Success { get; set; }
    public T? Data { get; set; }

    public ErrorType ErrorType { get; set; } = ErrorType.None;
    public string? ErrorMessage { get; set; }
}