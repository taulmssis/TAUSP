namespace TAUPortal.Dtos.Assignment
{
    public record AssignmentMaterialUploadDto(
        
        IFormFile File,
        string? Title

        );
}
