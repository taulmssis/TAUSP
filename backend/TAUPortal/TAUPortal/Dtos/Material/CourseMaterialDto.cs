namespace TAUPortal.Dtos.Material
{
    public record CourseMaterialDto(
        int Id,
        int SectionId,
        string Title,
        string MaterialUrl,
        DateTime UploadedAt
    );
}
