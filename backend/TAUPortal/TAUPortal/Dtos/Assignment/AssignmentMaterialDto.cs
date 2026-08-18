namespace TAUPortal.Dtos.Assignment
{
    public record AssignmentMaterialDto(
        int MaterialId,
        string? Title,
        string FileURL,
        DateTime UploadedAt
    );
}