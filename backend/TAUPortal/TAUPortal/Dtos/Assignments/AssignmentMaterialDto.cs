namespace TAUPortal.Dtos.Assignments
{
    public record AssignmentMaterialDto(
        int MaterialId,
        string? Title,
        string FileURL,
        DateTime UploadedAt
    );
}