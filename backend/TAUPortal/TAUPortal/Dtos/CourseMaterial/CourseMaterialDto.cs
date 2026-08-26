namespace TAUPortal.Dtos.CourseMaterial
{
    public record CourseMaterialDto(
        int Id,
        int SectionId,
        string Title,
        string MaterialURL,
        DateTime UploadedAt
    );
}
