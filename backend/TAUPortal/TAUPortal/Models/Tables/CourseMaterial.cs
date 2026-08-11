namespace TAUPortal.Models.Tables
{
    public class CourseMaterial
    {
        public int ID { get; set; }

        public int SectionID { get; set; }

        public required string Title { get; set; }

        public required string MaterialURL { get; set; }
        
        public DateTime UploadedAt { get; set; }

        public Section Section { get; set; } = null!;
    }
}
